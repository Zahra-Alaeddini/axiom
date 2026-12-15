import { useRef, useState } from "react";
import { useSessionStore } from "../stores/sessionStore";
import { Database, FolderOpen, Plus, Activity, Loader2, Sparkles, ChevronRight } from "lucide-react";
import { createSession, uploadH5ad } from "../lib/api";

export function Sidebar() {
  const {
    sessionId,
    sessionName,
    nObs,
    nVars,
    status,
    backendOnline,
    setSession,
    setDataInfo,
    setStatus,
    setError,
    reset,
  } = useSessionStore();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleNewAnalysis = async () => {
    if (!backendOnline) {
      setError("Backend is offline. Start the Python server first.");
      return;
    }
    try {
      setStatus("loading");
      const session = await createSession("Untitled Analysis");
      reset();
      setSession(session.id, session.name);
      setDataInfo(0, 0); // reset until file loaded
      setStatus("idle");
    } catch (err: any) {
      setError(err.message || "Failed to create session");
    }
  };

  const handleLoadClick = () => {
    if (!sessionId) {
      // Auto-create session then open file picker
      handleNewAnalysis().then(() => {
        setTimeout(() => fileInputRef.current?.click(), 100);
      });
      return;
    }
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processFile(file);
    // reset input so same file can be selected again
    e.target.value = "";
  };

  const processFile = async (file: File) => {
    if (!/\.(h5ad|h5)$/i.test(file.name)) {
      setError("Only .h5ad files are supported");
      return;
    }

    let currentSessionId = sessionId;
    if (!currentSessionId) {
      try {
        const session = await createSession(file.name.replace(/\.(h5ad|h5)$/i, ""));
        setSession(session.id, session.name);
        currentSessionId = session.id;
      } catch (err: any) {
        setError(err.message);
        return;
      }
    }

    setUploading(true);
    setStatus("loading");
    try {
      const result = await uploadH5ad(currentSessionId!, file);
      setDataInfo(result.n_obs, result.n_vars);
      setSession(currentSessionId!, file.name.replace(/\.(h5ad|h5)$/i, ""));
      setStatus("idle");
      setError(null);
    } catch (err: any) {
      setError(err.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <aside className="axiom-sidebar hidden w-64 shrink-0 border-r border-white/[.07] bg-[#0a1421] md:flex md:flex-col">
      {/* Logo */}
      <div className="h-[62px] flex items-center px-4 border-b border-white/[.07]">
        <div className="flex items-center gap-2">
          <div className="grid h-8 w-8 place-items-center rounded-[10px] border border-cyan-200/20 bg-gradient-to-br from-cyan-200/20 to-blue-400/10 font-semibold text-cyan-100 shadow-[0_0_22px_rgba(34,211,238,.09)]">A</div>
          <div><span className="block text-sm font-semibold tracking-tight text-slate-100">Axiom</span><span className="block text-[9px] tracking-[.16em] text-slate-500">SINGLE-CELL STUDIO</span></div>
        </div>
        <div className="ml-auto">
          <span
            className={`inline-block w-2 h-2 rounded-full ${
              backendOnline ? "bg-axiom-success" : "bg-axiom-danger"
            }`}
            title={backendOnline ? "Backend online" : "Backend offline"}
          />
        </div>
      </div>

      {/* New Analysis */}
      <div className="p-3 pt-4">
        <button
          onClick={handleNewAnalysis}
          disabled={status === "loading"}
          className="group w-full flex items-center gap-2.5 rounded-lg border border-cyan-200/20 bg-gradient-to-r from-cyan-200/15 to-blue-300/[.07] px-3 py-2.5 text-xs font-semibold text-cyan-100 transition hover:border-cyan-200/35 hover:from-cyan-200/20 disabled:opacity-50"
        >
          <Plus size={16} />
          New Analysis
        </button>
      </div>

      {/* Current Session */}
      <div className="px-3 py-3">
        <p className="mb-2.5 px-1 text-[9px] font-semibold uppercase tracking-[.2em] text-slate-500">Active project</p>
        <div className="rounded-xl border border-white/[.08] bg-white/[.025] p-3.5">
          <div className="flex items-center gap-2 mb-1">
            <FolderOpen size={14} className="shrink-0 text-cyan-200" />
            <span className="truncate text-xs font-medium text-slate-200">{sessionName}</span>
          </div>
          {nObs !== null && nObs > 0 && (
            <div className="text-xs text-axiom-muted mt-1">
              {nObs.toLocaleString()} cells · {nVars?.toLocaleString()} genes
            </div>
          )}
          <div className="flex items-center gap-1.5 mt-2">
            <Activity
              size={12}
              className={
                status === "running" || status === "loading"
                  ? "text-axiom-success animate-pulse"
                  : "text-axiom-muted"
              }
            />
            <span className="text-xs capitalize text-axiom-muted">{status}</span>
          </div>
        </div>
      </div>

      {/* Data */}
      <div className="flex-1 px-3 py-3">
        <p className="mb-2.5 px-1 text-[9px] font-semibold uppercase tracking-[.2em] text-slate-500">Data</p>
        <button
          onClick={handleLoadClick}
          disabled={uploading || !backendOnline}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs text-slate-300 transition hover:bg-white/[.045] hover:text-white disabled:opacity-50"
        >
          {uploading ? (
            <Loader2 size={16} className="animate-spin text-axiom-accent" />
          ) : (
            <Database size={16} className="text-axiom-muted" />
          )}
          {uploading ? "Uploading…" : "Load .h5ad"}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".h5ad,.h5"
          className="hidden"
          onChange={handleFileChange}
        />
      </div>

      <div className="border-t border-white/[.07] p-3">
        <div className="flex items-center gap-2 rounded-lg bg-white/[.025] px-3 py-2.5 text-[10px] text-slate-500"><Sparkles size={13} className="text-cyan-300"/><span>Analysis workspace</span><ChevronRight size={12} className="ml-auto opacity-50"/></div>
      </div>
    </aside>
  );
}
