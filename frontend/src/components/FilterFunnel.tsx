"use client";

import { FunnelCounts, PipelineTiming } from "@/lib/types";

interface Props {
  funnel: FunnelCounts;
  timing: PipelineTiming;
}

const STAGES = [
  { key: "start", label: "BFS + Zone2", color: "#6366f1", timingKey: "bfs_ms" },
  { key: "post_isolation", label: "1. Isolation", color: "#3b82f6", timingKey: "isolation_ms" },
  { key: "post_compliance", label: "2. Compliance", color: "#8b5cf6", timingKey: "compliance_ms" },
  { key: "post_permission", label: "3. Permission", color: "#f59e0b", timingKey: "permission_ms" },
  { key: "post_temporal", label: "4. Temporal", color: "#10b981", timingKey: "temporal_ms" },
  { key: "post_derivability", label: "5. Derivability", color: "#ef4444", timingKey: "derivability_ms" },
] as const;

export default function FilterFunnel({ funnel, timing }: Props) {
  const maxCount = funnel.start || 1;

  return (
    <div className="funnel-wrapper">
      <div className="funnel-header">
        <h2 className="section-title">Filter Funnel</h2>
        <div className="timing-badge">
          ⚡ Total: {timing.total_ms.toFixed(1)}ms
        </div>
      </div>
      <div className="funnel-bars">
        {STAGES.map((stage, i) => {
          const count = funnel[stage.key as keyof FunnelCounts] as number;
          const prev = i === 0 ? count : (funnel[STAGES[i - 1].key as keyof FunnelCounts] as number);
          const dropped = prev - count;
          const pct = Math.round((count / maxCount) * 100);
          const stageMs = timing[stage.timingKey as keyof PipelineTiming] as number;

          return (
            <div key={stage.key} className="funnel-row">
              <div className="funnel-label">
                <span className="funnel-stage-name">{stage.label}</span>
                <span className="funnel-stage-time">{stageMs.toFixed(1)}ms</span>
              </div>
              <div className="funnel-bar-track">
                <div
                  className="funnel-bar-fill"
                  style={{
                    width: `${pct}%`,
                    background: stage.color,
                  }}
                />
              </div>
              <div className="funnel-count-group">
                <span className="funnel-count" style={{ color: stage.color }}>
                  {count}
                </span>
                {dropped > 0 && (
                  <span className="funnel-dropped">-{dropped}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
