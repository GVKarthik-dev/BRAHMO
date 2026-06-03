from models.user import User
from pipeline.db import get_supabase
from typing import Optional

def resolve_entry_point(user: User) -> str:
    """
    Resolves the starting hierarchy level ID (entry point) for the user's department.
    
    Rules:
    - Finds hierarchy levels in the user's department.
    - Picks the level >= user.ceiling_level with the smallest level_number (highest rank).
    - If department is not in hierarchy (e.g. admin, quality, pharmacy), uses fallbacks:
      - Admin/Quality/Admin Department: HL-01 or HL-03-ADMIN
      - Pharmacy: HL-03-CLIN
      - Default: HL-01
    """
    supabase = get_supabase()
    
    # Query all hierarchy levels for the organization
    response = supabase.table("hierarchy_levels").select("*").eq("org_id", user.org_id).execute()
    levels = response.data or []
    
    # Filter by user department (case-insensitive)
    user_dept = user.department.lower() if user.department else ""
    dept_levels = []
    
    for lvl in levels:
        lvl_dept = lvl.get("department")
        if lvl_dept and lvl_dept.lower() == user_dept:
            dept_levels.append(lvl)
            
    if dept_levels:
        # Filter levels accessible under the ceiling (level_number >= user.ceiling_level)
        accessible_dept_levels = [l for l in dept_levels if l["level_number"] >= user.ceiling_level]
        if accessible_dept_levels:
            # Sort by level_number ascending (highest rank, e.g. 5 is higher than 10)
            accessible_dept_levels.sort(key=lambda x: x["level_number"])
            return accessible_dept_levels[0]["id"]
        else:
            # If none are accessible under ceiling, return the highest department level anyway
            dept_levels.sort(key=lambda x: x["level_number"])
            return dept_levels[0]["id"]
            
    # Fallbacks for non-matching departments
    if user_dept in ["admin", "quality"] or user.role.upper() in ["ADMIN", "QUALITY"]:
        # Find HL-03-ADMIN if exists, otherwise HL-01
        admin_lvl = next((l["id"] for l in levels if l["id"] == "HL-03-ADMIN"), None)
        if admin_lvl:
            return admin_lvl
            
    elif user_dept == "pharmacy" or user.role.upper() == "PHARMACY":
        # Find HL-03-CLIN if exists, otherwise HL-01
        clin_lvl = next((l["id"] for l in levels if l["id"] == "HL-03-CLIN"), None)
        if clin_lvl:
            return clin_lvl
            
    # Default fallback: Hospital root level (HL-01)
    root_lvl = next((l["id"] for l in levels if l["level_number"] == 1), None)
    if root_lvl:
        return root_lvl
        
    # Return whatever first node exists or a hardcoded fallback
    return levels[0]["id"] if levels else "HL-01"
