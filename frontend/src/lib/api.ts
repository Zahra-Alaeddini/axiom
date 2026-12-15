const BASE = "http://127.0.0.1:8741/api/v1";

export async function checkBackendHealth(): Promise<boolean> {
  try {
    const res = await fetch("http://127.0.0.1:8741/health", { signal: AbortSignal.timeout(2000) });
    return res.ok;
  } catch {
    return false;
  }
}

export async function createSession(name = "Untitled Analysis") {
  const res = await fetch(`${BASE}/sessions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to create session: ${text}`);
  }
  return res.json() as Promise<{ id: string; name: string; status: string }>;
}

export async function uploadH5ad(sessionId: string, file: File) {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${BASE}/data/upload/${sessionId}`, {
    method: "POST",
    body: form,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Upload failed: ${text}`);
  }
  return res.json() as Promise<{
    session_id: string;
    n_obs: number;
    n_vars: number;
    message: string;
  }>;
}

export async function runAgentStream(
  sessionId: string,
  message: string,
  onStep: (step: any) => void
) {
  const res = await fetch(`${BASE}/agents/run`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ session_id: sessionId, message }),
  });

  if (!res.ok || !res.body) {
    const text = await res.text().catch(() => "");
    throw new Error(`Agent request failed: ${text}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";
    for (const line of lines) {
      if (line.startsWith("data: ")) {
        try {
          const data = JSON.parse(line.slice(6));
          onStep(data);
        } catch {
          // ignore partial JSON
        }
      }
    }
  }
}


export interface ProjectSummary {
  id: string; name: string; status: string; adata_path?: string | null;
  metadata: Record<string, any>; history: any[]; created_at: string; updated_at: string;
}

export async function listProjects(): Promise<ProjectSummary[]> {
  const res = await fetch(`${BASE}/sessions`);
  if (!res.ok) throw new Error("Unable to load local projects");
  return res.json();
}

export async function getProject(id: string): Promise<ProjectSummary> {
  const res = await fetch(`${BASE}/sessions/${id}`);
  if (!res.ok) throw new Error("Unable to open project");
  return res.json();
}

export async function renameProject(id: string, name: string): Promise<ProjectSummary> {
  const res = await fetch(`${BASE}/sessions/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) });
  if (!res.ok) throw new Error("Unable to rename project");
  return res.json();
}

export async function deleteProject(id: string, deleteData = false): Promise<void> {
  const res = await fetch(`${BASE}/sessions/${id}?delete_data=${deleteData}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Unable to delete project");
}

export async function downloadProjectReport(id: string, format: "pdf" | "html" | "reproducibility.json") {
  const res = await fetch(`${BASE}/reports/${id}/${format}`);
  if (!res.ok) throw new Error(`Unable to export ${format.toUpperCase()} report`);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = format === "reproducibility.json" ? `axiom-${id.slice(0, 8)}-reproducibility.json` : `axiom-${id.slice(0, 8)}-report.${format}`;
  document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}

export type WorkflowStep = { analysis_type: string; params: Record<string, any> };
export type AxiomWorkflow = { id: string; name: string; description: string; steps: WorkflowStep[]; updated_at: string };
export async function listWorkflows(id: string): Promise<AxiomWorkflow[]> {
  const r = await fetch(`${BASE}/workflows/${id}`); if (!r.ok) throw new Error("Could not load workflows"); return r.json();
}
export async function saveWorkflow(id: string, workflow: { name: string; description: string; steps: WorkflowStep[] }): Promise<AxiomWorkflow> {
  const r = await fetch(`${BASE}/workflows/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(workflow) });
  if (!r.ok) throw new Error(await r.text()); return r.json();
}
export async function runWorkflow(id: string, workflowId: string) {
  const r = await fetch(`${BASE}/workflows/${id}/${workflowId}/run`, { method: "POST" }); if (!r.ok) throw new Error(await r.text()); return r.json();
}
export async function deleteWorkflow(id: string, workflowId: string) {
  const r = await fetch(`${BASE}/workflows/${id}/${workflowId}`, { method: "DELETE" }); if (!r.ok) throw new Error("Could not delete workflow");
}
export async function backupProject(id: string) {
  const r = await fetch(`${BASE}/backup/${id}`); if (!r.ok) throw new Error("Backup failed");
  const blob = await r.blob(); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = `axiom-${id.slice(0,8)}-backup.zip`; a.click(); URL.revokeObjectURL(url);
}
export async function restoreProject(file: File) {
  const form = new FormData(); form.append("file", file);
  const r = await fetch(`${BASE}/backup/restore`, { method: "POST", body: form }); if (!r.ok) throw new Error(await r.text()); return r.json() as Promise<{ restored: boolean; id: string; name: string; dataset_restored: boolean }>;
}
