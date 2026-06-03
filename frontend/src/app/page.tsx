"use client";

import { useState, useEffect, useMemo } from "react";
import { User, PipelineResult, HierarchyLevel, HierarchyData } from "@/lib/types";
import { fetchUsers, fetchHierarchy, runPipeline } from "@/lib/api";
import UserSelector from "@/components/UserSelector";
import FilterFunnel from "@/components/FilterFunnel";
import DAGViewer from "@/components/DAGViewer";
import CandidateTable from "@/components/CandidateTable";
import ComparisonView from "@/components/ComparisonView";

export default function Home() {
  const [users, setUsers] = useState<User[]>([]);
  const [hierarchy, setHierarchy] = useState<HierarchyData>({ levels: [], edges: [] });
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [pipelineResult, setPipelineResult] = useState<PipelineResult | null>(null);
  const [viewMode, setViewMode] = useState<"single" | "compare">("single");
  const [loading, setLoading] = useState(true);
  const [pipelineLoading, setPipelineLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initial load
  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [usersData, hierarchyData] = await Promise.all([
          fetchUsers(),
          fetchHierarchy(),
        ]);
        setUsers(usersData);
        setHierarchy(hierarchyData);
        if (usersData.length > 0) {
          setSelectedUserId(usersData[0].id);
        }
      } catch (err: any) {
        console.error(err);
        setError(err.message || "Failed to connect to the backend API. Make sure the backend server is running.");
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Run pipeline when selected user changes
  useEffect(() => {
    if (!selectedUserId || viewMode !== "single") return;

    async function execute() {
      try {
        setPipelineLoading(true);
        const res = await runPipeline(selectedUserId!);
        setPipelineResult(res);
      } catch (err: any) {
        console.error(err);
        setError(err.message || "Failed to execute pipeline.");
      } finally {
        setPipelineLoading(false);
      }
    }
    execute();
  }, [selectedUserId, viewMode]);

  // Compute reachable level IDs for the DAG viewer
  const reachableLevelIds = useMemo(() => {
    const reachable = new Set<string>();
    const entryId = pipelineResult?.entry_point_level_id;
    if (!entryId || !hierarchy.levels) return reachable;

    const queue = [entryId];
    reachable.add(entryId);

    while (queue.length > 0) {
      const currentId = queue.shift()!;
      const currentLvl = hierarchy.levels.find((l) => l.id === currentId);
      if (currentLvl && currentLvl.parent_ids) {
        for (const parentId of currentLvl.parent_ids) {
          if (!reachable.has(parentId)) {
            reachable.add(parentId);
            queue.push(parentId);
          }
        }
      }
    }
    return reachable;
  }, [pipelineResult, hierarchy]);

  if (loading) {
    return (
      <div className="app-loading-screen">
        <div className="spinner"></div>
        <h2>Initializing BRAHMO Rules Engine...</h2>
        <p>Connecting to backend API and loading database resources</p>
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* Header */}
      <header className="app-header">
        <div className="header-brand">
          <div className="brand-logo">🌌</div>
          <div>
            <h1>BRAHMO</h1>
            <p>Rules Engine & BFS Hierarchy Pipeline</p>
          </div>
        </div>
        <div className="header-actions">
          <div className="view-selector-tabs">
            <button
              onClick={() => setViewMode("single")}
              className={`tab-btn ${viewMode === "single" ? "active" : ""}`}
            >
              🔍 Single User Analyzer
            </button>
            <button
              onClick={() => setViewMode("compare")}
              className={`tab-btn ${viewMode === "compare" ? "active" : ""}`}
            >
              👥 Side-by-Side Comparer
            </button>
          </div>
          <span className="status-indicator">
            <span className="pulse-dot"></span> Backend Connected
          </span>
        </div>
      </header>

      {error && (
        <div className="error-banner">
          <div className="error-content">
            <span className="error-icon">⚠️</span>
            <div className="error-text">
              <h4>System Error</h4>
              <p>{error}</p>
            </div>
          </div>
          <button className="error-close" onClick={() => setError(null)}>
            &times;
          </button>
        </div>
      )}

      {/* Main Content Area */}
      <main className="app-main-content">
        {viewMode === "single" ? (
          <div className="single-user-layout">
            <div className="layout-sidebar">
              <UserSelector
                users={users}
                selectedId={selectedUserId}
                onSelect={setSelectedUserId}
              />
            </div>
            <div className="layout-content">
              {pipelineLoading ? (
                <div className="pipeline-loading-card">
                  <div className="spinner"></div>
                  <h3>Processing Rules Engine Pipeline...</h3>
                  <p>Resolving starting nodes, running BFS hierarchy traversal, checking compliance, permissions, status and redundancy</p>
                </div>
              ) : pipelineResult ? (
                <div className="pipeline-dashboard-grid">
                  <div className="dashboard-row-top">
                    {/* Funnel chart */}
                    <div className="dashboard-card funnel-card">
                      <FilterFunnel
                        funnel={pipelineResult.funnel}
                        timing={pipelineResult.timing}
                      />
                    </div>
                    {/* DAG Hierarchy Map */}
                    <div className="dashboard-card dag-card">
                      <DAGViewer
                        levels={hierarchy.levels}
                        reachableLevelIds={reachableLevelIds}
                        entryPointId={pipelineResult.entry_point_level_id}
                      />
                    </div>
                  </div>
                  {/* Candidates table */}
                  <div className="dashboard-card table-card">
                    <CandidateTable candidates={pipelineResult.candidates} />
                  </div>
                </div>
              ) : (
                <div className="select-user-prompt">
                  <h3>Select a user to analyze the pipeline execution</h3>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="compare-users-layout">
            <ComparisonView users={users} />
          </div>
        )}
      </main>
    </div>
  );
}
