export interface User {
  id: string;
  org_id: string;
  name: string;
  role: string;
  department: string | null;
  ceiling_level: number;
  write_ceiling: number | null;
  compliance_clearance: string[];
  status: string | null;
}

export interface CandidateNode {
  id: string;
  hierarchy_level_id: string;
  type: "CONSTRAINT" | "DECISION" | "ANTI_PATTERN" | "FACT";
  title: string;
  content: string;
  importance: number;
  distance_from_entry: number;
  zone: "GLOBAL" | "ADDRESSED" | "FLOATING";
  compression_hint: "FULL" | "COMPRESSED" | "CONSTRAINT_ONLY";
  department: string | null;
  compliance_tags: string[];
  status: string;
  derivability_score: number;
}

export interface FunnelCounts {
  start: number;
  post_isolation: number;
  post_compliance: number;
  post_permission: number;
  post_temporal: number;
  post_derivability: number;
}

export interface PipelineTiming {
  total_ms: number;
  resolver_ms: number;
  bfs_ms: number;
  zone2_ms: number;
  isolation_ms: number;
  compliance_ms: number;
  permission_ms: number;
  temporal_ms: number;
  derivability_ms: number;
  assembly_ms: number;
}

export interface PipelineResult {
  user_id: string;
  entry_point_level_id: string;
  candidates: CandidateNode[];
  funnel: FunnelCounts;
  timing: PipelineTiming;
}

export interface HierarchyLevel {
  id: string;
  org_id: string;
  level_number: number;
  level_name: string;
  department: string | null;
  parent_ids: string[];
  zone: number;
}

export interface HierarchyData {
  levels: HierarchyLevel[];
  edges: Array<{
    id: string;
    source_id: string;
    target_id: string;
    edge_type: string;
    confidence: number;
  }>;
}
