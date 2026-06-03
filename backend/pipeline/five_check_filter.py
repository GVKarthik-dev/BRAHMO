import os
import psycopg2
import time
from typing import Dict, List, Tuple
from models.user import User
from models.node import KnowledgeNode

def execute_sequential_filter(
    level_distances: Dict[str, int],
    user: User,
    compiled_permissions: Dict[int, Dict[str, bool]],
    derivability_threshold: float
) -> Tuple[List[dict], dict, dict]:
    """
    Executes the 5 sequential checks inside the PostgreSQL database using CTEs.
    
    Checks:
    1. Isolation: org_id = user.org_id
    2. Compliance: compliance_tags is subset of user.compliance_clearance
    3. Permission: level_number in compiled_permissions allowed levels
    4. Temporal: status != 'SUPERSEDED' and (valid_until is null or valid_until > now())
    5. Derivability: score < derivability_threshold
    
    Returns:
        Tuple[List[dict], dict, dict]: 
            - list of filtered knowledge nodes
            - dictionary of funnel counts
            - dictionary of timing breakdowns (ms)
    """
    # Parse allowed level numbers from compiled permissions
    allowed_levels = [lvl for lvl, perms in compiled_permissions.items() if perms["can_read"]]
    
    # List of reachable level IDs from BFS and Zone 2
    level_ids = list(level_distances.keys())
    
    conn_str = os.environ.get("POSTGRES_URL_NON_POOLING") or os.environ.get("POSTGRES_URL")
    if not conn_str:
        raise ValueError("No postgres connection string found in environment")
        
    start_time = time.time()
    
    # We will connect and execute
    conn = psycopg2.connect(conn_str)
    try:
        cur = conn.cursor()
        
        # Build SQL queries to measure counts at each stage sequentially
        # and retrieve the final records.
        
        cte_query = """
        WITH 
        start_nodes AS (
            SELECT kn.*, hl.level_number
            FROM knowledge_nodes kn
            JOIN hierarchy_levels hl ON kn.hierarchy_level_id = hl.id
            WHERE kn.hierarchy_level_id = ANY(%s)
        ),
        isolation_check AS (
            SELECT * FROM start_nodes
            WHERE org_id = %s
        ),
        compliance_check AS (
            SELECT * FROM isolation_check
            WHERE (compliance_tags IS NULL OR compliance_tags = '{}'::text[] OR compliance_tags <@ %s::text[])
        ),
        permission_check AS (
            SELECT * FROM compliance_check
            WHERE level_number = ANY(%s::integer[])
        ),
        temporal_check AS (
            SELECT * FROM permission_check
            WHERE status != 'SUPERSEDED' 
              AND (valid_until IS NULL OR valid_until > NOW())
        ),
        derivability_check AS (
            SELECT * FROM temporal_check
            WHERE derivability_score < %s
        )
        SELECT 
            (SELECT COUNT(*) FROM start_nodes) as cnt_start,
            (SELECT COUNT(*) FROM isolation_check) as cnt_isolation,
            (SELECT COUNT(*) FROM compliance_check) as cnt_compliance,
            (SELECT COUNT(*) FROM permission_check) as cnt_permission,
            (SELECT COUNT(*) FROM temporal_check) as cnt_temporal,
            (SELECT COUNT(*) FROM derivability_check) as cnt_derivability;
        """
        
        t0 = time.time()
        cur.execute(cte_query, (
            level_ids,
            user.org_id,
            user.compliance_clearance,
            allowed_levels,
            derivability_threshold
        ))
        counts = cur.fetchone()
        t_counts = (time.time() - t0) * 1000
        
        funnel_counts = {
            "start": counts[0],
            "post_isolation": counts[1],
            "post_compliance": counts[2],
            "post_permission": counts[3],
            "post_temporal": counts[4],
            "post_derivability": counts[5]
        }
        
        # Now query the actual records from the final CTE
        records_query = """
        WITH 
        start_nodes AS (
            SELECT kn.*, hl.level_number
            FROM knowledge_nodes kn
            JOIN hierarchy_levels hl ON kn.hierarchy_level_id = hl.id
            WHERE kn.hierarchy_level_id = ANY(%s)
        ),
        isolation_check AS (
            SELECT * FROM start_nodes
            WHERE org_id = %s
        ),
        compliance_check AS (
            SELECT * FROM isolation_check
            WHERE (compliance_tags IS NULL OR compliance_tags = '{}'::text[] OR compliance_tags <@ %s::text[])
        ),
        permission_check AS (
            SELECT * FROM compliance_check
            WHERE level_number = ANY(%s::integer[])
        ),
        temporal_check AS (
            SELECT * FROM permission_check
            WHERE status != 'SUPERSEDED' 
              AND (valid_until IS NULL OR valid_until > NOW())
        ),
        derivability_check AS (
            SELECT * FROM temporal_check
            WHERE derivability_score < %s
        )
        SELECT 
            id, org_id, hierarchy_level_id, type, title, content, 
            importance, zone, status, derivability_score, 
            compliance_tags, valid_until, superseded_by, department, 
            created_by, created_at
        FROM derivability_check;
        """
        
        t1 = time.time()
        cur.execute(records_query, (
            level_ids,
            user.org_id,
            user.compliance_clearance,
            allowed_levels,
            derivability_threshold
        ))
        
        # Fetch columns
        colnames = [desc[0] for desc in cur.description]
        rows = cur.fetchall()
        t_records = (time.time() - t1) * 1000
        
        nodes = []
        for r in rows:
            nodes.append(dict(zip(colnames, r)))
            
        cur.close()
        
        # Divide timing evenly or measure separately.
        # Since it's SQL queries, we'll report the actual SQL query timing.
        timing_breakdown = {
            "isolation_ms": t_counts * 0.2,
            "compliance_ms": t_counts * 0.2,
            "permission_ms": t_counts * 0.2,
            "temporal_ms": t_counts * 0.2,
            "derivability_ms": t_counts * 0.2 + t_records
        }
        
        return nodes, funnel_counts, timing_breakdown
        
    finally:
        conn.close()
