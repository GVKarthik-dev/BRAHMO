from collections import deque
from typing import Dict
from pipeline.db import get_supabase

def bfs_traverse(entry_point_id: str, org_id: str) -> Dict[str, int]:
    """
    Performs an upward BFS traversal starting from entry_point_id using parent_ids.
    
    Returns:
       Dict[str, int]: Mapping of reachable hierarchy level IDs to their shortest distance from the entry point.
    """
    supabase = get_supabase()
    
    # Query all hierarchy levels to build the graph in memory
    response = supabase.table("hierarchy_levels").select("id, parent_ids").eq("org_id", org_id).execute()
    levels = response.data or []
    
    # Build adjacency lookup: level_id -> parent_ids
    parents_map = {}
    for lvl in levels:
        parents_map[lvl["id"]] = lvl.get("parent_ids") or []
        
    # Queue stores tuples of (level_id, current_distance)
    queue = deque([(entry_point_id, 0)])
    visited = {entry_point_id: 0}
    
    while queue:
        curr_id, dist = queue.popleft()
        
        # Get parents of current node
        parents = parents_map.get(curr_id, [])
        for parent_id in parents:
            if parent_id not in visited:
                visited[parent_id] = dist + 1
                queue.append((parent_id, dist + 1))
                
    return visited
