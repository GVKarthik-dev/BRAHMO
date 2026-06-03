import time
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from typing import List

from models.user import User
from models.candidate_set import (
    PipelineRunResponse, FunnelCounts, PipelineTiming, CandidateNode
)
from pipeline.db import get_supabase
from pipeline.permission_compiler import compile_permissions
from pipeline.entry_point_resolver import resolve_entry_point
from pipeline.bfs_traversal import bfs_traverse
from pipeline.zone2_injector import inject_zone2
from pipeline.five_check_filter import execute_sequential_filter
from pipeline.candidate_assembler import assemble_candidates

app = FastAPI(title="BRAHMO Rules Engine Pipeline API")

# Add CORS Middleware to allow requests from the React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify the exact domains
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/api/users", response_model=List[User])
def get_users():
    """
    Fetches all mock users from the Supabase database.
    """
    supabase = get_supabase()
    response = supabase.table("users").select("*").execute()
    if not response.data:
        raise HTTPException(status_code=404, detail="No users found in database")
    
    users = []
    for u in response.data:
        # Default compliance_clearance to empty array if null
        if u.get("compliance_clearance") is None:
            u["compliance_clearance"] = []
        users.append(User(**u))
    return users

@app.get("/api/hierarchy")
def get_hierarchy():
    """
    Returns hierarchy levels and edges for DAG rendering in the frontend.
    """
    supabase = get_supabase()
    levels_res = supabase.table("hierarchy_levels").select("*").execute()
    edges_res = supabase.table("edges").select("*").execute()
    
    return {
        "levels": levels_res.data or [],
        "edges": edges_res.data or []
    }

@app.get("/api/pipeline/run/{user_id}", response_model=PipelineRunResponse)
def run_pipeline(user_id: str):
    """
    Executes the full rules engine pipeline for a given user.
    """
    supabase = get_supabase()
    total_start = time.time()
    
    # 1. Fetch User
    user_res = supabase.table("users").select("*").eq("id", user_id).execute()
    if not user_res.data:
        raise HTTPException(status_code=404, detail=f"User {user_id} not found")
    
    user_data = user_res.data[0]
    if user_data.get("compliance_clearance") is None:
        user_data["compliance_clearance"] = []
    user = User(**user_data)
    
    # 2. Resolve Entry Point
    t_resolver_start = time.time()
    entry_point_id = resolve_entry_point(user)
    t_resolver = (time.time() - t_resolver_start) * 1000
    
    # 3. Compile Permissions (Session Compiler)
    t_perms_start = time.time()
    compiled_permissions = compile_permissions(user)
    t_perms = (time.time() - t_perms_start) * 1000
    
    # 4. BFS Traversal
    t_bfs_start = time.time()
    level_distances = bfs_traverse(entry_point_id, user.org_id)
    t_bfs = (time.time() - t_bfs_start) * 1000
    
    # 5. Zone 2 Injection
    t_zone2_start = time.time()
    level_distances_with_zone2 = inject_zone2(level_distances, user.org_id)
    t_zone2 = (time.time() - t_zone2_start) * 1000
    
    # 6. Fetch Org Config for thresholds and budgets
    org_res = supabase.table("organizations").select("*").eq("id", user.org_id).execute()
    if org_res.data:
        org_config = org_res.data[0].get("config") or {}
    else:
        org_config = {}
        
    derivability_threshold = org_config.get("derivability_threshold", 0.7)
    max_candidate_set = org_config.get("max_candidate_set", 50)
    token_budget = org_config.get("token_budget", 4000)
    
    # 7. Five-Check Sequential Filter (SQL CTE execution)
    t_filter_start = time.time()
    filtered_nodes, funnel_counts_dict, check_timings = execute_sequential_filter(
        level_distances_with_zone2,
        user,
        compiled_permissions,
        derivability_threshold
    )
    t_filter = (time.time() - t_filter_start) * 1000
    
    # 8. Candidate Set Assembly
    t_assembler_start = time.time()
    candidates = assemble_candidates(
        filtered_nodes,
        level_distances_with_zone2,
        max_candidate_set=max_candidate_set,
        token_budget=token_budget
    )
    t_assembler = (time.time() - t_assembler_start) * 1000
    
    total_ms = (time.time() - total_start) * 1000
    
    # Build response objects
    funnel = FunnelCounts(**funnel_counts_dict)
    timing = PipelineTiming(
        total_ms=total_ms,
        resolver_ms=t_resolver,
        bfs_ms=t_bfs,
        zone2_ms=t_zone2,
        isolation_ms=check_timings["isolation_ms"],
        compliance_ms=check_timings["compliance_ms"],
        permission_ms=check_timings["permission_ms"],
        temporal_ms=check_timings["temporal_ms"],
        derivability_ms=check_timings["derivability_ms"],
        assembly_ms=t_assembler
    )
    
    return PipelineRunResponse(
        user_id=user.id,
        entry_point_level_id=entry_point_id,
        candidates=candidates,
        funnel=funnel,
        timing=timing
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
