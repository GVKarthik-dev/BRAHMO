"use client";

import { User } from "@/lib/types";

const ROLE_COLORS: Record<string, string> = {
  ADMIN: "#f59e0b",
  HOD: "#8b5cf6",
  EDITOR: "#3b82f6",
  QUALITY: "#10b981",
  VIEWER: "#64748b",
};

const ROLE_ICONS: Record<string, string> = {
  ADMIN: "🛡️",
  HOD: "👨‍⚕️",
  EDITOR: "✏️",
  QUALITY: "🔬",
  VIEWER: "👁️",
};

interface Props {
  users: User[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export default function UserSelector({ users, selectedId, onSelect }: Props) {
  return (
    <div className="user-selector">
      <h2 className="section-title">Select User</h2>
      <div className="user-grid">
        {users.map((user) => {
          const role = user.role.toUpperCase();
          const color = ROLE_COLORS[role] || "#64748b";
          const icon = ROLE_ICONS[role] || "👤";
          const isSelected = user.id === selectedId;

          return (
            <button
              key={user.id}
              className={`user-card ${isSelected ? "selected" : ""}`}
              style={
                {
                  "--accent": color,
                  borderColor: isSelected ? color : "transparent",
                  boxShadow: isSelected ? `0 0 0 2px ${color}40` : undefined,
                } as React.CSSProperties
              }
              onClick={() => onSelect(user.id)}
            >
              <div className="user-card-top">
                <span className="user-icon">{icon}</span>
                <span
                  className="user-role-badge"
                  style={{ background: color + "22", color }}
                >
                  {role}
                </span>
              </div>
              <div className="user-card-name">{user.name}</div>
              <div className="user-card-meta">
                {user.department && (
                  <span className="meta-chip dept">
                    {user.department}
                  </span>
                )}
                <span className="meta-chip level">L{user.ceiling_level}</span>
                {user.compliance_clearance.length > 0 && (
                  <span className="meta-chip clearance">
                    {user.compliance_clearance.join(", ")}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
