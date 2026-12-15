import { useSessionStore } from "../stores/sessionStore";

export function StatusBar() {
  const { status, nObs, nVars, backendOnline } = useSessionStore();

  return (
    <footer className="h-8 shrink-0 border-t border-white/[.06] bg-[#0a1421] flex items-center px-4 text-[10px] text-slate-500">
      <div className="flex items-center gap-4">
        <span className="flex items-center gap-1.5">
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              status === "running" || status === "loading"
                ? "bg-axiom-success animate-pulse"
                : status === "error"
                ? "bg-axiom-danger"
                : "bg-axiom-muted"
            }`}
          />
          {status}
        </span>
        {nObs !== null && nObs > 0 && (
          <span>
            {nObs.toLocaleString()} × {nVars?.toLocaleString()}
          </span>
        )}
        <span className="flex items-center gap-1.5">
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              backendOnline ? "bg-axiom-success" : "bg-axiom-danger"
            }`}
          />
          {backendOnline ? "Backend" : "Backend offline"}
        </span>
      </div>
      <div className="ml-auto flex items-center gap-1.5 text-[10px] text-slate-600"><span className="h-1 w-1 rounded-full bg-cyan-300/70"/> Axiom workspace</div>
    </footer>
  );
}
