import pytest
from models.user import User
from pipeline.db import get_supabase
from pipeline.permission_compiler import compile_permissions
from pipeline.entry_point_resolver import resolve_entry_point
from pipeline.bfs_traversal import bfs_traverse
from pipeline.zone2_injector import inject_zone2
from pipeline.five_check_filter import execute_sequential_filter

def test_five_checks_sequential_funnel():
    """
    Validates that the sequential filtering rules correctly decrement or maintain
    candidate counts at each filter check.
    """
    supabase = get_supabase()
    
    # 1. Fetch Nurse Priya
    user_res = supabase.table("users").select("*").eq("id", "U-PRIYA").execute()
    assert user_res.data
    user_data = user_res.data[0]
    if user_data.get("compliance_clearance") is None:
        user_data["compliance_clearance"] = []
    user = User(**user_data)
    
    # 2. Resolve Entry Point
    entry_point = resolve_entry_point(user)
    assert entry_point == "HL-10-ORTHO-W"
    
    # 3. Compile Permissions
    perms = compile_permissions(user)
    
    # 4. BFS Traversal
    bfs_levels = bfs_traverse(entry_point, user.org_id)
    
    # 5. Zone 2 Injection
    bfs_with_zone2 = inject_zone2(bfs_levels, user.org_id)
    assert "HL-GLOBAL" in bfs_with_zone2
    
    # 6. Execute 5-Check Filter
    nodes, funnel, timings = execute_sequential_filter(
        bfs_with_zone2,
        user,
        perms,
        derivability_threshold=0.7
    )
    
    # Validate sequential count drops
    assert funnel["start"] >= funnel["post_isolation"]
    assert funnel["post_isolation"] >= funnel["post_compliance"]
    assert funnel["post_compliance"] >= funnel["post_permission"]
    assert funnel["post_permission"] >= funnel["post_temporal"]
    assert funnel["post_temporal"] >= funnel["post_derivability"]
    
    print("\nFunnel Counts breakdown for Nurse Priya:")
    for stage, count in funnel.items():
        print(f" - {stage}: {count}")
        
    # Verify Nurse Priya cannot see MNPI or HOD nodes
    for node in nodes:
        # Nurse Priya has no compliance clearances, so she should see no MNPI/CONFIDENTIAL nodes
        assert not any(tag in ["MNPI", "CONFIDENTIAL", "PHI"] for tag in node.get("compliance_tags", []))
        
        # Nurse Priya is Level 10 VIEWER. Her permitted read levels are >= 10.
        # Thus, she should not see nodes with level_number < 10 (e.g. level 1, 3, 5, 8).
        # We need to look up hierarchy level level_number for this node.
        # Let's verify the query itself enforced this:
        # Wait, the node's hierarchy level number is stored in the DB.
        # Let's query the hierarchy level of the node.
        lvl_res = supabase.table("hierarchy_levels").select("level_number").eq("id", node["hierarchy_level_id"]).execute()
        assert lvl_res.data
        node_lvl_num = lvl_res.data[0]["level_number"]
        assert node_lvl_num >= 10 or node["hierarchy_level_id"] == "HL-GLOBAL" # global constraints (HL-GLOBAL) are level 3, but wait!
        # Wait, are global constraints HL-GLOBAL level 3? 
        # Yes! In the database, HL-GLOBAL has level_number 3.
        # If HL-GLOBAL is level 3, and Nurse Priya's ceiling is 10, does she see HL-GLOBAL nodes?
        # Ah! In Check 3 (Permission check):
        # "Nurse at L10 can't see L4 HOD decisions."
        # If HL-GLOBAL level number is 3, does she see HL-GLOBAL nodes?
        # Wait, in the database, `HL-GLOBAL` has `level_number` = 3.
        # If the permission check requires `level_number >= user.ceiling_level`, then `3 >= 10` is False!
        # So she would NOT see HL-GLOBAL nodes if they are checked by Check 3!
        # Wait, is that correct? Let's check the timing and counts.
        # Let's print out if any HL-GLOBAL nodes survived or were filtered out.
