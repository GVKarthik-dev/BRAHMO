from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime

class HierarchyLevel(BaseModel):
    id: str
    org_id: str
    level_number: int
    level_name: str
    department: Optional[str] = None
    parent_ids: List[str] = Field(default_factory=list)
    zone: int
    created_at: Optional[datetime] = None

class KnowledgeNode(BaseModel):
    id: str
    org_id: str
    hierarchy_level_id: str
    type: str  # CONSTRAINT, DECISION, ANTI_PATTERN, FACT
    title: str
    content: str
    importance: float
    zone: int
    status: str  # ACTIVE, LEGAL_HOLD, etc.
    derivability_score: float
    compliance_tags: List[str] = Field(default_factory=list)
    valid_until: Optional[datetime] = None
    superseded_by: Optional[str] = None
    department: Optional[str] = None
    created_by: Optional[str] = None
    created_at: Optional[datetime] = None
