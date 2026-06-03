from pydantic import BaseModel
from typing import List, Optional

class CandidateNode(BaseModel):
    id: str
    hierarchy_level_id: str
    type: str  # CONSTRAINT, DECISION, ANTI_PATTERN, FACT
    title: str
    content: str
    importance: float
    distance_from_entry: int
    zone: str  # ADDRESSED, GLOBAL, FLOATING
    compression_hint: str  # FULL, COMPRESSED, CONSTRAINT_ONLY
    department: Optional[str] = None
    compliance_tags: List[str]
    status: str
    derivability_score: float

class FunnelCounts(BaseModel):
    start: int
    post_isolation: int
    post_compliance: int
    post_permission: int
    post_temporal: int
    post_derivability: int

class PipelineTiming(BaseModel):
    total_ms: float
    resolver_ms: float
    bfs_ms: float
    zone2_ms: float
    isolation_ms: float
    compliance_ms: float
    permission_ms: float
    temporal_ms: float
    derivability_ms: float
    assembly_ms: float

class PipelineRunResponse(BaseModel):
    user_id: str
    entry_point_level_id: str
    candidates: List[CandidateNode]
    funnel: FunnelCounts
    timing: PipelineTiming
