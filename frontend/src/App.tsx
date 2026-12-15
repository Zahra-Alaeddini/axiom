import { useEffect, useState } from "react";
import { ArrowLeft, Atom } from "lucide-react";
import { Sidebar } from "./components/Sidebar";
import { MainCanvas } from "./components/MainCanvas";
import { AgentPanel } from "./components/AgentPanel";
import { CommandPalette } from "./components/CommandPalette";
import { StatusBar } from "./components/StatusBar";
import { LandingPage } from "./components/LandingPage";
import { useSessionStore } from "./stores/sessionStore";
import { WorkflowStudio } from "./components/WorkflowStudio";
import { backupProject, restoreProject } from "./lib/api";
import { getEdition, type AxiomEdition } from "./lib/edition";
import { Archive, Workflow as WorkflowIcon } from "lucide-react";
import { checkBackendHealth, listProjects, getProject, renameProject, deleteProject, type ProjectSummary } from "./lib/api";

function App() {
  const [cmdOpen, setCmdOpen] = useState(false);
  const [view, setView] = useState<"landing" | "workspace">("landing");
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [edition, setEdition] = useState<AxiomEdition | null>(null);
  const [workflowOpen, setWorkflowOpen] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const { setBackendOnline, backendOnline, lastError, setError, sessionId } = useSessionStore();

  useEffect(() => {
    const check = async () => {
      const online = await checkBackendHealth();
      setBackendOnline(online);
      if (online) { try { setProjects(await listProjects()); setEdition(await getEdition()); } catch { /* backend may still be initializing */ } }
    };
    check();
    const id = setInterval(check, 5000);
    return () => clearInterval(id);
  }, [setBackendOnline]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        if (view === "workspace") setCmdOpen((v) => !v);
      }
      if (e.key === "Escape") setCmdOpen(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [view]);

  const refreshProjects = async () => { try { setProjects(await listProjects()); } catch { /* keep last known library */ } };

  const handleRenameProject = async (id: string, currentName: string) => {
    const next = window.prompt("Rename project", currentName);
    if (!next?.trim()) return;
    try { await renameProject(id, next.trim()); await refreshProjects(); }
    catch (error: any) { setError(error.message || "Could not rename project"); }
  };

  const handleDeleteProject = async (id: string, name: string) => {
    if (!window.confirm(`Delete project metadata for “${name}”? The source dataset will be kept.`)) return;
    try { await deleteProject(id, false); await refreshProjects(); }
    catch (error: any) { setError(error.message || "Could not delete project"); }
  };

  const openProject = async (id: string) => {
    try {
      const project = await getProject(id);
      useSessionStore.getState().reset();
      useSessionStore.getState().setSession(project.id, project.name);
      const nObs = Number(project.metadata?.n_obs || 0);
      const nVars = Number(project.metadata?.n_vars || 0);
      useSessionStore.getState().setDataInfo(nObs, nVars);
      setView("workspace");
    } catch (error: any) { setError(error.message || "Could not open project"); }
  };

  if (view === "landing") {
    return <LandingPage backendOnline={backendOnline} edition={edition?.edition} projects={projects} onOpenProject={openProject} onRenameProject={handleRenameProject} onDeleteProject={handleDeleteProject} onLaunch={() => setView("workspace")} />;
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-axiom-bg text-white">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="workspace-topbar axiom-workspace-topbar">
          <button onClick={() => setView("landing")} className="workspace-back">
            <ArrowLeft size={14} /> Overview
          </button>
          <div className="flex items-center gap-2 text-[10px] font-semibold tracking-[.18em] text-slate-400">
            <span className="grid h-7 w-7 place-items-center rounded-lg border border-cyan-200/15 bg-cyan-200/[.06]"><Atom size={14} className="text-cyan-200" /></span> AXIOM WORKSPACE
          </div>
          <div className="ml-auto flex items-center gap-1.5 text-[10px] text-slate-400">
            {edition?.demo && <span className="rounded-md border border-amber-300/20 bg-amber-300/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-amber-200">Demo Edition · Backup in Full</span>}
            {sessionId && <><button onClick={() => setWorkflowOpen(true)} className="inline-flex items-center gap-1.5 rounded-md border border-white/10 px-2.5 py-1.5 hover:bg-white/5"><WorkflowIcon size={13}/> Workflows</button>{!edition?.demo && <><button onClick={() => backupProject(sessionId).catch(e => setError(e.message))} className="inline-flex items-center gap-1.5 rounded-md border border-white/10 px-2.5 py-1.5 hover:bg-white/5"><Archive size={13}/> Backup</button><label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-white/10 px-2.5 py-1.5 hover:bg-white/5"><Archive size={13}/> Restore<input type="file" accept=".zip" className="hidden" disabled={restoring} onChange={async e => { const file=e.target.files?.[0]; if(!file)return; setRestoring(true); try { const r=await restoreProject(file); await refreshProjects(); await openProject(r.id); } catch(err:any) { setError(err.message || "Restore failed"); } finally { setRestoring(false); e.target.value=""; } }} /></label></>}<button onClick={() => import("./lib/api").then(m => m.downloadProjectReport(sessionId, "html"))} className="rounded-md border border-white/10 px-2.5 py-1.5 hover:bg-white/5">Export HTML</button><button onClick={() => import("./lib/api").then(m => m.downloadProjectReport(sessionId, "pdf"))} className="rounded-md border border-cyan-300/20 px-2.5 py-1.5 text-cyan-200 hover:bg-cyan-300/10">Export PDF</button><button onClick={() => import("./lib/api").then(m => m.downloadProjectReport(sessionId, "reproducibility.json"))} className="rounded-md border border-white/10 px-2.5 py-1.5 hover:bg-white/5">Run metadata</button></> }
            <span className={`h-1.5 w-1.5 rounded-full ${backendOnline ? "bg-teal-400" : "bg-amber-400"}`} /> {backendOnline ? "Local engine connected" : "Backend offline"}
          </div>
        </div>
        {lastError && (
          <div className="px-4 py-2 bg-axiom-danger/10 border-b border-axiom-danger/30 text-sm text-red-400 flex items-center justify-between">
            <span>{lastError}</span>
            <button onClick={() => setError(null)} className="text-xs opacity-70 hover:opacity-100">Dismiss</button>
          </div>
        )}
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          <MainCanvas />
          <AgentPanel />
        </div>
        <StatusBar />
      </div>
      {workflowOpen && <WorkflowStudio onClose={() => setWorkflowOpen(false)} demo={!!edition?.demo} maxSteps={edition?.limits?.workflow_steps ?? 20} />}
      <CommandPalette open={cmdOpen} onOpenChange={setCmdOpen} />
    </div>
  );
}

export default App;
