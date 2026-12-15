export type AxiomEdition = { edition: "demo" | "full"; demo: boolean; limits: null | { projects: number; upload_mb: number; workflow_steps: number }; features: Record<string, boolean> };
const BASE = "http://127.0.0.1:8741/api/v1";
export async function getEdition(): Promise<AxiomEdition> {
  const r = await fetch(`${BASE}/edition`); if (!r.ok) throw new Error("Could not read edition information"); return r.json();
}
