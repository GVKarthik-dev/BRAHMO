"use client";

import { useState, useEffect } from "react";
import { User, PipelineResult } from "@/lib/types";
import { runPipeline } from "@/lib/api";

interface Props {
  users: User[];
}

const STAGE_LABELS = [
  { key: "start", label: "Start Nodes (BFS + Zone 2)" },
  { key: "post_isolation", label: "1. Post-Isolation" },
  { key: "post_compliance", label: "2. Post-Compliance" },
  { key: "post_permission", label: "3. Post-Permission" },
  { key: "post_temporal", label: "4. Post-Temporal" },
  { key: "post_derivability", label: "5. Post-Derivability" },
] as const;

export default function ComparisonView({ users }: Props) {
  const [comparedUserIds, setComparedUserIds] = useState<string[]>([]);
  const [results, setResults] = useState<Record<string, PipelineResult>>({});
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Fetch pipeline result when a user is added to comparison
  useEffect(() => {
    comparedUserIds.forEach((userId) => {
      if (results[userId] || loading[userId] || errors[userId]) return;

      setLoading((prev) => ({ ...prev, [userId]: true }));
      runPipeline(userId)
        .then((res) => {
          setResults((prev) => ({ ...prev, [userId]: res }));
        })
        .catch((err) => {
          setErrors((prev) => ({ ...prev, [userId]: err.message || "Failed to load" }));
        })
        .finally(() => {
          setLoading((prev) => ({ ...prev, [userId]: false }));
        });
    });
  }, [comparedUserIds, results, loading, errors]);

  const handleToggleUser = (userId: string) => {
    if (comparedUserIds.includes(userId)) {
      setComparedUserIds(comparedUserIds.filter((id) => id !== userId));
    } else {
      if (comparedUserIds.length >= 3) {
        // Limit to 3 users for side-by-side visual neatness
        alert("You can compare up to 3 users at a time.");
        return;
      }
      setComparedUserIds([...comparedUserIds, userId]);
    }
  };

  return (
    <div className="comparison-section">
      <h2 className="section-title">Side-by-Side User Comparison</h2>
      <p className="section-desc">
        Select up to 3 users to compare their entry points, execution speeds, rules-engine filtering funnels, and final candidate sets side-by-side.
      </p>

      {/* User Checklist */}
      <div className="comparison-user-toggles">
        {users.map((user) => {
          const isChecked = comparedUserIds.includes(user.id);
          return (
            <button
              key={user.id}
              onClick={() => handleToggleUser(user.id)}
              className={`comparison-toggle-btn ${isChecked ? "active" : ""}`}
            >
              <span className="checkbox-indicator">{isChecked ? "✓" : "+"}</span>
              <span className="name">{user.name}</span>
              <span className="role">{user.role}</span>
            </button>
          );
        })}
      </div>

      {comparedUserIds.length === 0 ? (
        <div className="comparison-empty">
          <div className="empty-icon">👥</div>
          <h3>No users selected for comparison</h3>
          <p>Click on the buttons above to select and compare users.</p>
        </div>
      ) : (
        <div className="comparison-grid" style={{ gridTemplateColumns: `repeat(${comparedUserIds.length}, minmax(0, 1fr))` }}>
          {comparedUserIds.map((userId) => {
            const user = users.find((u) => u.id === userId);
            const userResult = results[userId];
            const isLoading = loading[userId];
            const error = errors[userId];

            if (!user) return null;

            return (
              <div key={userId} className="comparison-column">
                <div className="comparison-column-header">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="user-name">{user.name}</h3>
                      <p className="user-dept-role">
                        {user.role} {user.department ? `• ${user.department}` : ""}
                      </p>
                    </div>
                    <button
                      className="remove-btn"
                      onClick={() => handleToggleUser(userId)}
                    >
                      &times;
                    </button>
                  </div>
                  <div className="user-meta-chips">
                    <span className="meta-chip">Level {user.ceiling_level}</span>
                    {user.compliance_clearance.map((c) => (
                      <span key={c} className="meta-chip clearance">
                        {c}
                      </span>
                    ))}
                  </div>
                </div>

                {isLoading && (
                  <div className="comparison-column-loading">
                    <div className="spinner"></div>
                    <p>Executing rules engine pipeline...</p>
                  </div>
                )}

                {error && (
                  <div className="comparison-column-error">
                    <p>⚠️ Error: {error}</p>
                  </div>
                )}

                {userResult && !isLoading && !error && (
                  <div className="comparison-column-body">
                    {/* Entry Point & Timing */}
                    <div className="comparison-block">
                      <h4>Execution Overview</h4>
                      <div className="details-table">
                        <div className="details-row">
                          <span className="label">Entry Point:</span>
                          <span className="value font-mono">{userResult.entry_point_level_id}</span>
                        </div>
                        <div className="details-row">
                          <span className="label">Total Latency:</span>
                          <span className="value highlight font-mono">
                            {userResult.timing.total_ms.toFixed(1)}ms
                          </span>
                        </div>
                        <div className="details-row">
                          <span className="label">Assembled Candidates:</span>
                          <span className="value highlight font-mono">
                            {userResult.candidates.length}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Funnel Dropoff */}
                    <div className="comparison-block">
                      <h4>Filter Funnel Dropoff</h4>
                      <div className="comparison-funnel">
                        {STAGE_LABELS.map((stage, index) => {
                          const count = userResult.funnel[stage.key as keyof typeof userResult.funnel] as number;
                          const prev = index === 0 ? count : (userResult.funnel[STAGE_LABELS[index - 1].key as keyof typeof userResult.funnel] as number);
                          const dropped = prev - count;
                          const maxCount = userResult.funnel.start || 1;
                          const pct = (count / maxCount) * 100;

                          return (
                            <div key={stage.key} className="comp-funnel-row">
                              <div className="comp-funnel-labels">
                                <span className="stage-name">{stage.label}</span>
                                <span className="stage-count">
                                  {count} {dropped > 0 && <span className="drop-indicator">(-{dropped})</span>}
                                </span>
                              </div>
                              <div className="comp-funnel-bar">
                                <div
                                  className="comp-funnel-bar-fill"
                                  style={{
                                    width: `${pct}%`,
                                    background: `hsl(${140 - index * 20}, 70%, 45%)`,
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Latency Breakdown */}
                    <div className="comparison-block">
                      <h4>Latency Breakdown</h4>
                      <div className="latency-list font-mono text-xs">
                        <div className="latency-item">
                          <span>Resolver:</span>
                          <span>{userResult.timing.resolver_ms.toFixed(2)}ms</span>
                        </div>
                        <div className="latency-item">
                          <span>BFS Traversal:</span>
                          <span>{userResult.timing.bfs_ms.toFixed(2)}ms</span>
                        </div>
                        <div className="latency-item">
                          <span>Zone 2 Inj:</span>
                          <span>{userResult.timing.zone2_ms.toFixed(2)}ms</span>
                        </div>
                        <div className="latency-item">
                          <span>Checks (SQL CTE):</span>
                          <span>
                            {(
                              userResult.timing.isolation_ms +
                              userResult.timing.compliance_ms +
                              userResult.timing.permission_ms +
                              userResult.timing.temporal_ms +
                              userResult.timing.derivability_ms
                            ).toFixed(2)}ms
                          </span>
                        </div>
                        <div className="latency-item">
                          <span>Assembly:</span>
                          <span>{userResult.timing.assembly_ms.toFixed(2)}ms</span>
                        </div>
                      </div>
                    </div>

                    {/* Assembled Node Types */}
                    <div className="comparison-block">
                      <h4>Final Candidates</h4>
                      <div className="comparison-nodes-list">
                        {userResult.candidates.length === 0 ? (
                          <p className="no-nodes-text">No candidates survived filtering.</p>
                        ) : (
                          userResult.candidates.slice(0, 8).map((node) => (
                            <div key={node.id} className="comp-node-item">
                              <div className="flex justify-between items-start">
                                <span className="node-id font-mono text-xs">{node.id}</span>
                                <span className="node-type font-mono text-[9px] px-1 rounded uppercase bg-slate-800 text-slate-300">
                                  {node.type}
                                </span>
                              </div>
                              <div className="node-title text-xs font-medium line-clamp-1">{node.title}</div>
                              <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                                <span>Dist: {node.distance_from_entry}</span>
                                <span className="text-yellow-500">{"★".repeat(node.importance)}</span>
                              </div>
                            </div>
                          ))
                        )}
                        {userResult.candidates.length > 8 && (
                          <div className="more-nodes-indicator">
                            + {userResult.candidates.length - 8} more candidates
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
