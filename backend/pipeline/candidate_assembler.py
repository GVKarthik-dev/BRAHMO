from typing import Dict, List
from models.candidate_set import CandidateNode

def assemble_candidates(
    filtered_nodes: List[dict],
    level_distances: Dict[str, int],
    max_candidate_set: int = 50,
    token_budget: int = 4000
) -> List[CandidateNode]:
    """
    Annotates, sorts, and limits candidate nodes based on importance, token budget, and max count.
    
    Annotations:
    - distance_from_entry: from BFS (lookup in level_distances)
    - zone: "GLOBAL" if node.zone == 2, else "ADDRESSED"
    - compression_hint: 
        - distance 0-1 -> FULL
        - distance 2 -> COMPRESSED
        - distance 3+ -> CONSTRAINT_ONLY
    """
    annotated_nodes = []
    
    for node in filtered_nodes:
        lvl_id = node.get("hierarchy_level_id")
        dist = level_distances.get(lvl_id, 999) # fallback for unmapped levels
        
        # Zone annotation
        # zone in DB is int (1 or 2).
        zone_db = node.get("zone", 1)
        zone_str = "GLOBAL" if zone_db == 2 or lvl_id == "HL-GLOBAL" else "ADDRESSED"
        
        # Compression Hint
        if dist <= 1:
            compression = "FULL"
        elif dist == 2:
            compression = "COMPRESSED"
        else:
            compression = "CONSTRAINT_ONLY"
            
        annotated_nodes.append({
            "id": node["id"],
            "hierarchy_level_id": lvl_id,
            "type": node["type"],
            "title": node["title"],
            "content": node["content"],
            "importance": float(node["importance"]),
            "distance_from_entry": dist,
            "zone": zone_str,
            "compression_hint": compression,
            "department": node.get("department"),
            "compliance_tags": node.get("compliance_tags") or [],
            "status": node.get("status", "ACTIVE"),
            "derivability_score": float(node.get("derivability_score", 0.0))
        })
        
    # Sort annotated nodes:
    # 1. Zone GLOBAL nodes first (often critical safety constraints)
    # 2. Then by importance descending
    # 3. Then by distance_from_entry ascending
    annotated_nodes.sort(key=lambda x: (x["zone"] != "GLOBAL", -x["importance"], x["distance_from_entry"]))
    
    final_candidates = []
    current_tokens = 0
    
    for candidate in annotated_nodes:
        # Stop if we hit the max count
        if len(final_candidates) >= max_candidate_set:
            break
            
        # Estimate token count (chars / 4)
        node_tokens = len(candidate["content"]) / 4
        
        # Stop if adding this node exceeds the token budget
        if current_tokens + node_tokens > token_budget:
            continue
            
        current_tokens += node_tokens
        
        final_candidates.append(CandidateNode(
            id=candidate["id"],
            hierarchy_level_id=candidate["hierarchy_level_id"],
            type=candidate["type"],
            title=candidate["title"],
            content=candidate["content"],
            importance=candidate["importance"],
            distance_from_entry=candidate["distance_from_entry"],
            zone=candidate["zone"],
            compression_hint=candidate["compression_hint"],
            department=candidate["department"],
            compliance_tags=candidate["compliance_tags"],
            status=candidate["status"],
            derivability_score=candidate["derivability_score"]
        ))
        
    return final_candidates
