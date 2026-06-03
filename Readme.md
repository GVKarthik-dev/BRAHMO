# BFS Traversal Knowledge Access & Compliance Pipeline

A dual-tier system consisting of a **FastAPI backend** and a **Next.js frontend** designed to simulate, traverse, and filter knowledge nodes in a healthcare organizational graph (specifically configured for **Supra Multi-Specialty Hospital**). It regulates access based on user hierarchy level, department, lifecycle status, compliance clearance, and derivability thresholds.

---

## 🏗️ Architecture & Pipeline Flow

The project leverages a **Directed Acyclic Graph (DAG)** of knowledge nodes connected by semantic relationships (`SUPPORTS`, `REQUIRES`, `DERIVED_FROM`, `SUPERSEDES`). Starting from resolved entry points in the hierarchy, it traverses the graph using a Breadth-First Search (BFS) algorithm, applying a strict **Five-Check Filter** to yield an authorized and compliance-validated candidate set of information.

```mermaid
graph TD
    User([Select User]) --> E_Resolver[Entry Point Resolver]
    E_Resolver --> BFS_Engine[BFS Traversal Engine]
    BFS_Engine --> Perm_Compiler[Permission Compiler]
    
    subgraph Five_Check_Filter [Core Five-Check Filter]
        Perm_Compiler --> C1{1. Ceiling Level Check}
        C1 -- Pass --> C2{2. Department Check}
        C2 -- Pass --> C3{3. Compliance Clearance}
        C3 -- Pass --> C4{4. Lifecycle Status}
        C4 -- Pass --> C5{5. Derivability Threshold}
    end
    
    C5 -- Pass --> Z2_Injector[Zone 2 Injector]
    Z2_Injector --> Assembler[Candidate Assembler]
    Assembler --> UI[Next.js Interactive UI]
```

---

## 📂 Project Structure

```directory
├── backend/                       # Python FastAPI Backend
│   ├── models/                    # Data validation & database models
│   │   ├── user.py                # User profiles and clearance models
│   │   ├── node.py                # Graph node definitions
│   │   └── candidate_set.py       # Candidate list representation
│   ├── pipeline/                  # BFS & access control filters
│   │   ├── entry_point_resolver.py# Resolves initial starting levels
│   │   ├── bfs_traversal.py       # Traverses graph nodes using BFS
│   │   ├── permission_compiler.py # Compiles rules & scopes
│   │   ├── five_check_filter.py   # Applies the 5 compliance checks
│   │   ├── zone2_injector.py      # Appends global/Zone 2 constraints
│   │   └── candidate_assembler.py # Deduplicates, scores, & limits outputs
│   ├── test/                      # Pytest validation scripts
│   │   ├── test_bfs.py
│   │   ├── test_five_checks.py
│   │   └── test_pipeline.py
│   ├── main.py                    # API entry point & router setup
│   └── pyproject.toml             # uv / python package configuration
│
├── frontend/                      # Next.js TypeScript Frontend
│   ├── src/
│   │   ├── app/                   # App Router pages & styling
│   │   │   ├── page.tsx           # Main dashboard interface
│   │   │   └── globals.css        # Tailwind V4 import
│   │   ├── components/            # Interactive UI components
│   │   │   ├── UserSelector.tsx   # Choose from 7 hospital user profiles
│   │   │   ├── DAGViewer.tsx      # Interactive DAG graph rendering
│   │   │   ├── FilterFunnel.tsx   # Funnel visualizer for the Five Checks
│   │   │   ├── ComparisonView.tsx # Side-by-side user output comparator
│   │   │   └── CandidateTable.tsx # Shows final filtered knowledge nodes
│   │   └── lib/
│   │       ├── types.ts           # Shared TypeScript interfaces
│   │       └── supabase.ts        # Supabase client instantiation
│   └── package.json
│
├── supabase/                      # Database Schemas & Seeds
│   ├── schema.sql                 # SQL schema definition for local migration
│   └── seed.sql                   # Initial database seeds
└── Readme.md                      # Main documentation
```

---

## 🗄️ Database Schema & Initial Data

The system uses a PostgreSQL database (hosted via Supabase) with five primary tables:

1. **`organizations`**: Stores configuration parameters like `token_budget` (default 4000), `max_candidate_set` (50), and `derivability_threshold` (0.7).
2. **`users`**: Represents the 7 active personnel profiles, each defined by their `ceiling_level` (1=highest, 12=lowest clearance), `department` (e.g., ortho, medicine, quality, admin), and `compliance_clearance` tags (`["MNPI", "PHI", "CONFIDENTIAL"]`).
3. **`hierarchy_levels`**: Maps organizational divisions from level 1 (Hospital) down to level 12 (individual Patients), specifying parents and zones (Zone 1 = Operational; Zone 2 = Global Constraints).
4. **`knowledge_nodes`**: Represents policies, constraints, decisions, and facts (e.g., `Warfarin-NSAID Interaction`, `Normal Vital Sign Ranges`, `Post-Op Vitals Monitoring`).
5. **`edges`**: Directed connections defining semantic dependency rules (`SUPPORTS`, `REQUIRES`, `DERIVED_FROM`, `SUPERSEDES`).

---

## ⚙️ Backend Pipeline Modules

### 1. [entry_point_resolver.py](file:///Users/karthik/Developer/learing-react/BFS%20Traversal/backend/pipeline/entry_point_resolver.py)
Determines starting points in the hierarchy tree based on the selected user's department and ceiling level. It locates corresponding hierarchy levels that represent the entry points for information access.

### 2. [bfs_traversal.py](file:///Users/karthik/Developer/learing-react/BFS%20Traversal/backend/pipeline/bfs_traversal.py)
Operates the Breadth-First Search (BFS) graph traversal engine. Taking the entry nodes, it crawls the knowledge graph along directed relationships in the `edges` table.

### 3. [permission_compiler.py](file:///Users/karthik/Developer/learing-react/BFS%20Traversal/backend/pipeline/permission_compiler.py)
Interprets roles, active scopes, and departments to compute active compile-time rules for the traversing user.

### 4. [five_check_filter.py](file:///Users/karthik/Developer/learing-react/BFS%20Traversal/backend/pipeline/five_check_filter.py)
Applies a strict validation sequence to each traversed node:
1. **Ceiling Level Check**: Ensures the node's hierarchy level number is $\ge$ the user's `ceiling_level` (since lower numbers equal higher clearance).
2. **Departmental Scope Check**: Matches the user's department to the node's department (allows universal null/global departments).
3. **Compliance Clearance Check**: Checks that all `compliance_tags` on the node (e.g., `CONFIDENTIAL`, `MNPI`) are present in the user's `compliance_clearance`.
4. **Lifecycle Status Check**: Blocks superseded nodes and handles restricted workflows (like `LEGAL_HOLD` or drafts).
5. **Derivability Check**: Compares the node's `derivability_score` to the organization's config threshold.

### 5. [zone2_injector.py](file:///Users/karthik/Developer/learing-react/BFS%20Traversal/backend/pipeline/zone2_injector.py)
Bypasses standard department limits to inject critical global constraints (Zone 2) that are universally applicable to all users but still subject to safety/clearance checks.

### 6. [candidate_assembler.py](file:///Users/karthik/Developer/learing-react/BFS%20Traversal/backend/pipeline/candidate_assembler.py)
Aggregates, deduplicates, and sorts nodes based on importance and relevance. It trims the results to respect the organization's configured `max_candidate_set` count and `token_budget` limit (calculating characters or words as token proxies).

---

## 🎨 Frontend Components Specification

- **[UserSelector.tsx](file:///Users/karthik/Developer/learing-react/BFS%20Traversal/frontend/src/components/UserSelector.tsx)**: Dropdown and profile card selector that allows testing of the system using any of the 7 predefined roles (e.g., Nurse Priya, Dr. Vikram (HOD), Admin Suresh).
- **[DAGViewer.tsx](file:///Users/karthik/Developer/learing-react/BFS%20Traversal/frontend/src/components/DAGViewer.tsx)**: Render structure representing the knowledge nodes and relationship edges as a visual nodes-and-links graph.
- **[FilterFunnel.tsx](file:///Users/karthik/Developer/learing-react/BFS%20Traversal/frontend/src/components/FilterFunnel.tsx)**: A progress chart outlining how many candidate nodes started the traversal, how many were rejected at each step of the Five-Check Filter, and how many passed.
- **[ComparisonView.tsx](file:///Users/karthik/Developer/learing-react/BFS%20Traversal/frontend/src/components/ComparisonView.tsx)**: Side-by-side portal comparing two different users to demonstrate how access control boundaries dynamically restrict or grant information visibility.
- **[CandidateTable.tsx](file:///Users/karthik/Developer/learing-react/BFS%20Traversal/frontend/src/components/CandidateTable.tsx)**: Dynamic paginated table displaying full metadata of the authorized candidate nodes.

---

## 🚀 Setup & Execution

### Prerequisites
- Python $\ge$ 3.12 (using [uv](https://github.com/astral-sh/uv) or pip)
- Node.js $\ge$ 20 (npm / pnpm / bun)
- Supabase account with configured database tables

### 1. Environment Configurations
Create a `.env` file in the root directory (already populated for you) containing:
```env
NEXT_PUBLIC_SUPABASE_URL="your-supabase-url"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key"
POSTGRES_URL="your-postgres-pooler-url"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
```

### 2. Backend Setup
Navigate to `/backend`, configure dependencies and run the server:
```bash
# Install dependencies
uv sync

# Run development server
uv run uvicorn main:app --reload --port 8000
```
API docs will be available at [http://localhost:8000/docs](http://localhost:8000/docs).

### 3. Frontend Setup
Navigate to `/frontend`, install packages and run Next.js:
```bash
# Install dependencies
npm install

# Run dev server
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to view the client dashboard.
