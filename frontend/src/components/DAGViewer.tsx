"use client";

import { HierarchyLevel } from "@/lib/types";
import { useMemo } from "react";

interface Props {
  levels: HierarchyLevel[];
  reachableLevelIds: Set<string>;
  entryPointId: string | null;
}

const ZONE_COLOR: Record<number, string> = {
  1: "#6366f1",
  2: "#f59e0b",
};

const DEPT_COLORS: Record<string, string> = {
  ortho:       "#3b82f6",
  medicine:    "#10b981",
  cardiology:  "#ef4444",
  paediatrics: "#8b5cf6",
  surgery:     "#f59e0b",
  icu:         "#06b6d4",
  pharmacy:    "#84cc16",
  quality:     "#f472b6",
  admin:       "#64748b",
};

export default function DAGViewer({ levels, reachableLevelIds, entryPointId }: Props) {
  // Group levels by level_number for layered layout
  const layerMap = useMemo(() => {
    const map = new Map<number, HierarchyLevel[]>();
    for (const lvl of levels) {
      const n = lvl.level_number;
      if (!map.has(n)) map.set(n, []);
      map.get(n)!.push(lvl);
    }
    return map;
  }, [levels]);

  const sortedLayerNums = useMemo(
    () => Array.from(layerMap.keys()).sort((a, b) => a - b),
    [layerMap]
  );

  return (
    <div className="dag-wrapper">
      <h2 className="section-title">DAG Hierarchy</h2>
      <div className="dag-legend">
        <span className="legend-dot" style={{ background: "#6366f1" }} />
        <span>Reachable</span>
        <span className="legend-dot" style={{ background: "#1e293b" }} />
        <span>Unreachable</span>
        <span className="legend-dot entry-pulse" style={{ background: "#f59e0b" }} />
        <span>Entry Point</span>
        <span className="legend-dot" style={{ background: "#f59e0b55", border: "1px solid #f59e0b" }} />
        <span>Zone 2 (Global)</span>
      </div>
      <div className="dag-layers">
        {sortedLayerNums.map((layerNum) => (
          <div key={layerNum} className="dag-layer">
            <div className="dag-layer-label">L{layerNum}</div>
            <div className="dag-layer-nodes">
              {layerMap.get(layerNum)!.map((lvl) => {
                const isEntry = lvl.id === entryPointId;
                const isReachable = reachableLevelIds.has(lvl.id);
                const isGlobal = lvl.zone === 2;
                const deptColor = lvl.department ? (DEPT_COLORS[lvl.department] || "#6366f1") : "#6366f1";

                return (
                  <div
                    key={lvl.id}
                    className={`dag-node ${isReachable ? "reachable" : "unreachable"} ${isEntry ? "entry" : ""} ${isGlobal ? "global-zone" : ""}`}
                    title={`${lvl.id}\n${lvl.level_name}${lvl.department ? ` (${lvl.department})` : ""}`}
                    style={{
                      borderColor: isEntry ? "#f59e0b" : isGlobal ? "#f59e0b" : isReachable ? deptColor : "#1e293b",
                      background: isEntry
                        ? "#f59e0b22"
                        : isGlobal
                        ? "#f59e0b11"
                        : isReachable
                        ? deptColor + "22"
                        : "#0f172a",
                      color: isReachable ? "#f1f5f9" : "#334155",
                    }}
                  >
                    <div className="dag-node-id">{lvl.id.replace("HL-", "")}</div>
                    <div className="dag-node-name">{lvl.level_name}</div>
                    {lvl.department && (
                      <div
                        className="dag-node-dept"
                        style={{ color: isReachable ? deptColor : "#334155" }}
                      >
                        {lvl.department}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
