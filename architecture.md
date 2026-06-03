# BRAHMO Rules Engine Pipeline: Implementation Plan

This document details the step-by-step roadmap for implementing the **BRAHMO Rules Engine Pipeline**. The system uses a FastAPI backend, Supabase DB, and a Next.js frontend to resolve user starting points, traverse a hierarchy level Directed Acyclic Graph (DAG) using BFS, inject global constraints, apply a strict 5-stage sequential filter, and assemble a prioritized candidate set.

---

## 🛠️ Step-by-Step Implementation Roadmap

### Phase 1: Database Setup & Pydantic Data Models
1. **Database Schema Verification**:
   - Ensure the Supabase DB schema is active. The tables are `organizations`, `users`, `hierarchy_levels`, `knowledge_nodes`, `edges`, and `audit_log`.
2. **Pydantic Models**:
   - Create schemas in `backend/models/`:
     - [user.py](backend/models/user.py): User validation schemas including department, ceiling_level, and compliance_clearance.
     - [node.py](backend/models/node.py): HierarchyLevel and KnowledgeNode models.
     - [candidate_set.py](backend/models/candidate_set.py): Structure for output annotated candidates.

### Phase 2: Core Backend Engine Pipeline
We will implement each pipeline component in `backend/pipeline/` as separate Python modules:

1. **[permission_compiler.py](backend/pipeline/permission_compiler.py)**:
   - Compiles user properties into an $O(1)$ lookup table mapping level numbers to read/write access.
   - VIEWER: read $\ge$ ceiling, write None.
   - EDITOR: read $\ge$ ceiling, write $\ge$ write_ceiling.
   - HOD: read all (1 to 12), write $\ge$ ceiling.
   - ADMIN: read all, write all.
2. **[entry_point_resolver.py](backend/pipeline/entry_point_resolver.py)**:
   - Maps user's department to the correct leaf node in `hierarchy_levels`.
   - Fallback logic: For departments without a hierarchy mapping (like `pharmacy`, `quality`, `admin`), resolve to division level (`HL-03`) or root (`HL-01`).
3. **[bfs_traversal.py](backend/pipeline/bfs_traversal.py)**:
   - Performs a FIFO queue-based upward traversal using the `parent_ids` array in `hierarchy_levels`.
   - Stores distances from the entry point. Returns `{hierarchy_level_id: distance}`.
4. **[zone2_injector.py](backend/pipeline/zone2_injector.py)**:
   - Queries and appends all nodes belonging to the global constraints zone (`zone = 2` / `HL-GLOBAL`) to the set of candidate levels.
5. **[five_check_filter.py](backend/pipeline/five_check_filter.py)**:
   - Takes the output of the previous check and passes it to the next.
   - **Check 1 (Isolation)**: Matches `org_id`.
   - **Check 2 (Compliance)**: Verifies node `compliance_tags` don't overlap with the user's blocked tags (e.g., non-cleared users blocked from MNPI).
   - **Check 3 (Permission)**: Applies the compiled $O(1)$ lookup dictionary of allowed hierarchy level numbers.
   - **Check 4 (Temporal)**: Ensures status $\neq$ `SUPERSEDES` and `valid_until > NOW()` or null.
   - **Check 5 (Derivability)**: Excludes nodes with `derivability_score >= 0.7` (configurable per organization).
   - *Optimization*: Execute checks using database filter queries to avoid pulling all rows into python memory.
6. **[candidate_assembler.py](backend/pipeline/candidate_assembler.py)**:
   - Annotates candidate nodes with type, importance, distance, zone, and compression hint:
     - Distance 0-1: `FULL`
     - Distance 2: `COMPRESSED`
     - Distance 3+: `CONSTRAINT_ONLY`
   - Enforces `max_candidate_set` limits and `token_budget` limits.

### Phase 3: API Service Setup
- Integrate all modules into [main.py](backend/main.py).
- Build the `/api/pipeline/run` endpoint accepting `user_id` as query parameter or body.
- Track processing duration at each check stage to provide a timing breakdown in the response.

### Phase 4: Frontend Development
1. **User Selection UI**: Choose a mock user and trigger the backend pipeline.
2. **Timing & Funnel Chart**:
   - Show funnel counts (starting node count, post-Check 1, post-Check 2, ..., final count).
   - Display a breakdown of performance latency.
3. **DAG Visualization**:
   - Render the hierarchy level graph (tree structure), coloring visited/reachable paths green and blocked/unreachable paths red.
4. **Candidate set table**:
   - Interactive table showcasing node titles, departments, importance, distance, zone, and compression hint.
5. **Comparison view**:
   - Side-by-side comparative viewport for 2 or 3 selected users.

---

## 🔍 Test & Verification Iterations

We will construct tests in `/backend/test/` to verify counts drop sequentially.

```bash
# Verify initial model parsing and permissions compiles correctly
uv run pytest backend/test/test_pipeline.py -k "test_permissions"

# Verify BFS traversal correctness (e.g. Nurse Priya visits 6 nodes)
uv run pytest backend/test/test_bfs.py

# Verify five checks decrement candidate counts correctly
uv run pytest backend/test/test_five_checks.py
```
