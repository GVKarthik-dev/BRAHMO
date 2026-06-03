from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime

class User(BaseModel):
    id: str
    org_id: str
    name: str
    role: str
    department: Optional[str] = None
    ceiling_level: int
    write_ceiling: Optional[int] = None
    compliance_clearance: List[str] = Field(default_factory=list)
    status: Optional[str] = "ACTIVE"
    created_at: Optional[datetime] = None
