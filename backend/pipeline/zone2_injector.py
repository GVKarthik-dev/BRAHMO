from typing import Dict
from pipeline.db import get_supabase

def inject_zone2(level_distances: Dict[str, int], org_id: str) -> Dict[str, int]:
    """
    Finds all hierarchy levels belonging to Zone 2 (GLOBAL) and injects them
    into the level_distances map with a distance of 0 (or a large sentinel like 999).
    
    This ensures that global constraint nodes are evaluated in the sequential filter.
    """
    supabase = get_supabase()
    
    # Query all hierarchy levels where zone = 2 (Global)
    response = supabase.table("hierarchy_levels").select("id").eq("org_id", org_id).eq("zone", 2).execute()
    global_levels = response.data or []
    
    # Create a copy of the level_distances dictionary to modify
    updated_distances = dict(level_distances)
    
    for lvl in global_levels:
        lvl_id = lvl["id"]
        if lvl_id not in updated_distances:
            # We set distance to 0 so they are treated as fully visible by default, 
            # or we could set it to a sentinel value like 999.
            # Let's use 0 so they are fully displayed (FULL compression_hint).
            updated_distances[lvl_id] = 0
            
    return updated_distances
