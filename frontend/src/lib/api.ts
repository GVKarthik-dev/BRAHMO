const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";

export async function fetchUsers() {
  const res = await fetch(`${BACKEND_URL}/api/users`);
  if (!res.ok) throw new Error("Failed to fetch users");
  return res.json();
}

export async function fetchHierarchy() {
  const res = await fetch(`${BACKEND_URL}/api/hierarchy`);
  if (!res.ok) throw new Error("Failed to fetch hierarchy");
  return res.json();
}

export async function runPipeline(userId: string) {
  const res = await fetch(`${BACKEND_URL}/api/pipeline/run/${userId}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Pipeline run failed");
  }
  return res.json();
}
