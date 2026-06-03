"use client";

import { useState, useMemo } from "react";
import { CandidateNode } from "@/lib/types";

interface Props {
  candidates: CandidateNode[];
}

const TYPE_COLORS: Record<string, string> = {
  CONSTRAINT: "#ef4444",
  DECISION: "#3b82f6",
  ANTI_PATTERN: "#f59e0b",
  FACT: "#10b981",
};

const COMPRESSION_COLORS: Record<string, string> = {
  FULL: "#10b981",
  COMPRESSED: "#f59e0b",
  CONSTRAINT_ONLY: "#ef4444",
};

export default function CandidateTable({ candidates }: Props) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [zoneFilter, setZoneFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"importance" | "distance" | "derivability">("importance");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [selectedNode, setSelectedNode] = useState<CandidateNode | null>(null);

  // Filter & Sort candidates
  const filteredAndSorted = useMemo(() => {
    let result = [...candidates];

    // Search
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.content.toLowerCase().includes(q) ||
          c.id.toLowerCase().includes(q) ||
          c.compliance_tags.some((t) => t.toLowerCase().includes(q))
      );
    }

    // Type Filter
    if (typeFilter !== "all") {
      result = result.filter((c) => c.type === typeFilter);
    }

    // Zone Filter
    if (zoneFilter !== "all") {
      result = result.filter((c) => c.zone === zoneFilter);
    }

    // Sort
    result.sort((a, b) => {
      let valA = 0;
      let valB = 0;

      if (sortBy === "importance") {
        valA = a.importance;
        valB = b.importance;
      } else if (sortBy === "distance") {
        valA = a.distance_from_entry;
        valB = b.distance_from_entry;
      } else if (sortBy === "derivability") {
        valA = a.derivability_score;
        valB = b.derivability_score;
      }

      if (valA < valB) return sortOrder === "asc" ? -1 : 1;
      if (valA > valB) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });

    return result;
  }, [candidates, search, typeFilter, zoneFilter, sortBy, sortOrder]);

  const toggleSort = (field: "importance" | "distance" | "derivability") => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("desc");
    }
  };

  return (
    <div className="candidate-section">
      <div className="section-header-row">
        <h2 className="section-title">Assembled Candidate Set ({filteredAndSorted.length})</h2>
        <div className="search-filter-controls">
          <input
            type="text"
            placeholder="Search nodes, tags..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="search-input"
          />
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Types</option>
            <option value="CONSTRAINT">Constraint</option>
            <option value="DECISION">Decision</option>
            <option value="ANTI_PATTERN">Anti-Pattern</option>
            <option value="FACT">Fact</option>
          </select>
          <select
            value={zoneFilter}
            onChange={(e) => setZoneFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Zones</option>
            <option value="GLOBAL">Global</option>
            <option value="ADDRESSED">Addressed</option>
            <option value="FLOATING">Floating</option>
          </select>
        </div>
      </div>

      <div className="table-container">
        <table className="candidate-table">
          <thead>
            <tr>
              <th>Node ID & Title</th>
              <th>Type</th>
              <th onClick={() => toggleSort("importance")} className="sortable">
                Importance {sortBy === "importance" ? (sortOrder === "asc" ? "▲" : "▼") : ""}
              </th>
              <th onClick={() => toggleSort("distance")} className="sortable">
                Distance {sortBy === "distance" ? (sortOrder === "asc" ? "▲" : "▼") : ""}
              </th>
              <th>Zone & Level</th>
              <th>Compression</th>
              <th onClick={() => toggleSort("derivability")} className="sortable">
                Derivability {sortBy === "derivability" ? (sortOrder === "asc" ? "▲" : "▼") : ""}
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredAndSorted.length === 0 ? (
              <tr>
                <td colSpan={7} className="empty-row">
                  No candidate nodes found matching criteria.
                </td>
              </tr>
            ) : (
              filteredAndSorted.map((node) => {
                const typeColor = TYPE_COLORS[node.type] || "#64748b";
                const compColor = COMPRESSION_COLORS[node.compression_hint] || "#64748b";

                return (
                  <tr
                    key={node.id}
                    onClick={() => setSelectedNode(node)}
                    className="candidate-row"
                  >
                    <td>
                      <div className="node-id-badge">{node.id}</div>
                      <div className="node-title">{node.title}</div>
                    </td>
                    <td>
                      <span
                        className="node-badge"
                        style={{ background: typeColor + "15", color: typeColor, borderColor: typeColor + "40" }}
                      >
                        {node.type}
                      </span>
                    </td>
                    <td>
                      <div className="importance-stars">
                        {"★".repeat(node.importance)}
                        <span className="inactive-stars">{"★".repeat(Math.max(0, 5 - node.importance))}</span>
                      </div>
                    </td>
                    <td className="text-center font-mono">{node.distance_from_entry}</td>
                    <td>
                      <div className="zone-info">
                        <span className="zone-badge">{node.zone}</span>
                        <span className="level-id">{node.hierarchy_level_id}</span>
                      </div>
                    </td>
                    <td>
                      <span
                        className="node-badge"
                        style={{ background: compColor + "15", color: compColor, borderColor: compColor + "40" }}
                      >
                        {node.compression_hint}
                      </span>
                    </td>
                    <td>
                      <div className="deriv-score">
                        <div className="score-bar-track">
                          <div
                            className="score-bar-fill"
                            style={{
                              width: `${node.derivability_score * 100}%`,
                              background: node.derivability_score >= 0.7 ? "#ef4444" : "#10b981",
                            }}
                          />
                        </div>
                        <span className="font-mono text-xs">
                          {node.derivability_score.toFixed(2)}
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Detail Modal */}
      {selectedNode && (
        <div className="modal-backdrop" onClick={() => setSelectedNode(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <span className="modal-node-id">{selectedNode.id}</span>
                <h3 className="modal-title">{selectedNode.title}</h3>
              </div>
              <button className="close-btn" onClick={() => setSelectedNode(null)}>
                &times;
              </button>
            </div>
            <div className="modal-body">
              <div className="modal-grid">
                <div className="modal-meta-card">
                  <h4>Metadata</h4>
                  <div className="meta-list">
                    <div className="meta-item">
                      <span className="meta-label">Type</span>
                      <span
                        className="node-badge"
                        style={{
                          background: (TYPE_COLORS[selectedNode.type] || "#64748b") + "15",
                          color: TYPE_COLORS[selectedNode.type] || "#64748b",
                        }}
                      >
                        {selectedNode.type}
                      </span>
                    </div>
                    <div className="meta-item">
                      <span className="meta-label">Hierarchy Level</span>
                      <span className="font-mono">{selectedNode.hierarchy_level_id}</span>
                    </div>
                    <div className="meta-item">
                      <span className="meta-label">Distance from entry</span>
                      <span className="font-mono">{selectedNode.distance_from_entry}</span>
                    </div>
                    <div className="meta-item">
                      <span className="meta-label">Zone</span>
                      <span className="font-semibold">{selectedNode.zone}</span>
                    </div>
                    <div className="meta-item">
                      <span className="meta-label">Compression Hint</span>
                      <span
                        className="node-badge"
                        style={{
                          background: (COMPRESSION_COLORS[selectedNode.compression_hint] || "#64748b") + "15",
                          color: COMPRESSION_COLORS[selectedNode.compression_hint] || "#64748b",
                        }}
                      >
                        {selectedNode.compression_hint}
                      </span>
                    </div>
                    <div className="meta-item">
                      <span className="meta-label">Importance</span>
                      <span className="text-yellow-500">{"★".repeat(selectedNode.importance)}</span>
                    </div>
                    <div className="meta-item">
                      <span className="meta-label">Derivability Score</span>
                      <span className="font-mono">{selectedNode.derivability_score.toFixed(3)}</span>
                    </div>
                  </div>
                </div>
                <div className="modal-content-card">
                  <h4>Content</h4>
                  <p className="node-content-text">{selectedNode.content}</p>
                  
                  {selectedNode.compliance_tags.length > 0 && (
                    <div className="compliance-tags-section">
                      <h5>Compliance Tags</h5>
                      <div className="tags-flex">
                        {selectedNode.compliance_tags.map((tag) => (
                          <span key={tag} className="tag-pill">
                            🛡️ {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
