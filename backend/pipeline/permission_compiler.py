from models.user import User
from typing import Dict

def compile_permissions(user: User) -> Dict[int, Dict[str, bool]]:
    """
    Compiles user permissions into an O(1) lookup table for levels 1 to 12.
    
    Access Matrix:
    - ADMIN: read and write all levels (1 to 12)
    - HOD: read all levels, write levels >= ceiling_level
    - EDITOR/QUALITY (and general roles): read levels >= ceiling_level, write levels >= write_ceiling
    - VIEWER: read levels >= ceiling_level, write nothing
    """
    lookup = {}
    role = user.role.upper() if user.role else ""
    
    for level in range(1, 13):
        can_read = False
        can_write = False
        
        if role == "ADMIN":
            can_read = True
            can_write = True
        elif role == "HOD":
            can_read = True
            can_write = level >= user.ceiling_level
        else:
            # VIEWER, EDITOR, QUALITY, etc.
            can_read = level >= user.ceiling_level
            if user.write_ceiling is not None:
                can_write = level >= user.write_ceiling
            else:
                can_write = False
                
        lookup[level] = {
            "can_read": can_read,
            "can_write": can_write
        }
        
    return lookup
