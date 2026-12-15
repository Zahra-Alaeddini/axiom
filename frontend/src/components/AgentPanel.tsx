import { useState, useRef, useEffect } from "react";
import { useSessionStore } from "../stores/sessionStore";
import { Send, Bot, Loader2, Sparkles, ChevronRight } from "lucide-react";
import { runAgentStream } from "../lib/api";

export function AgentPanel() {
  const {
    sessionId,
    nObs,
    agentLogs,
    addAgentLog,
    setStatus,
    clearLogs,
    setPlots,
    setError,
  } = useSessionStore();

  const [input, setInput] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const logsEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [agentLogs]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !sessionId || isRunning) return;
    if (!nObs || nObs === 0) {
      setError("Load a dataset first");
      return;
    }

    setIsRunning(true);
    setStatus("running");
    clearLogs();

    try {
      await runAgentStream(sessionId, input, (step) => {
        if (step.agent) {
          addAgentLog({
            agent: step.agent,
            status: step.status,
            message: step.message || "",
            data: step.data,
          });

          if (step.agent === "visualize" && step.status === "completed" && step.data?.plots) {
            setPlots(step.data.plots);
          }
        }
      });
    } catch (err: any) {
      addAgentLog({
        agent: "system",
        status: "failed",
        message: String(err.message || err),
      });
      setError(String(err.message || err));
    } finally {
      setIsRunning(false);
      setStatus("idle");
      setInput("");
    }
  };

  const suggestions = [
    "Run full analysis",
    "Quality control only",
    "Cluster and find markers",
    "Show UMAP",
  ];

  return (
    <aside className="axiom-agent-panel flex max-h-[42vh] w-full shrink-0 flex-col border-t border-white/[.07] bg-[#0b1624] md:max-h-none md:w-[330px] md:border-l md:border-t-0">
      <div className="flex h-[62px] items-center border-b border-white/[.07] px-4">
        <div className="mr-2.5 grid h-8 w-8 place-items-center rounded-lg border border-violet-200/15 bg-violet-300/[.08] text-violet-200"><Bot size={16}/></div>
        <div><span className="block text-xs font-semibold text-slate-100">AI assistant</span><span className="mt-0.5 block text-[9px] text-slate-500">Natural-language analysis</span></div>
        {isRunning && (
          <Loader2 size={14} className="ml-auto animate-spin text-axiom-accent" />
        )}
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto p-4">
        {agentLogs.length === 0 ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-violet-200/10 bg-gradient-to-br from-violet-300/[.08] to-cyan-300/[.025] p-4">
              <div className="mb-3 flex items-center gap-2 text-violet-200"><Sparkles size={14}/><span className="text-[10px] font-semibold uppercase tracking-[.14em]">Axiom intelligence</span></div>
              <p className="text-xs font-medium text-slate-200">{sessionId && nObs ? "What would you like to explore?" : "Your analysis copilot is ready."}</p>
              <p className="mt-1.5 text-[10px] leading-5 text-slate-500">{sessionId && nObs ? "Describe an analysis task in plain language. The agents will plan and execute the relevant steps." : "Import a dataset to start an interactive analysis with your AI agents."}</p>
            </div>
            {sessionId && nObs ? (
              <div className="space-y-2"><p className="px-1 text-[9px] font-semibold uppercase tracking-[.18em] text-slate-600">Suggested prompts</p><div className="flex flex-col gap-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    onClick={() => setInput(s)}
                    className="group flex items-center justify-between rounded-lg border border-white/[.07] bg-white/[.02] px-3 py-2.5 text-left text-[10px] text-slate-400 transition hover:border-cyan-200/20 hover:bg-cyan-200/[.04] hover:text-cyan-100"
                  >
                    {s}<ChevronRight size={12} className="opacity-40 transition group-hover:translate-x-0.5"/>
                  </button>
                ))}
              </div></div>
            ) : null}
          </div>
        ) : (
          agentLogs.map((log, i) => (
            <div
              key={i}
              className="rounded-xl border border-white/[.07] bg-white/[.025] p-3 text-xs"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-medium capitalize text-axiom-accent">{log.agent}</span>
                <span
                  className={
                    log.status === "completed"
                      ? "text-axiom-success"
                      : log.status === "failed" || log.status === "error"
                      ? "text-axiom-danger"
                      : log.status === "running" || log.status === "planning"
                      ? "text-axiom-warning"
                      : "text-axiom-muted"
                  }
                >
                  {log.status}
                </span>
              </div>
              <p className="text-axiom-muted leading-relaxed">{log.message}</p>
            </div>
          ))
        )}
        <div ref={logsEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="border-t border-white/[.07] bg-[#09131f] p-3">
        <div className="relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              !sessionId
                ? "Create a session first…"
                : !nObs
                ? "Load data first…"
                : "Tell the agents what to do…"
            }
            disabled={isRunning || !sessionId}
            className="w-full rounded-xl border border-white/[.09] bg-white/[.035] px-3 py-3 pr-11 text-xs text-slate-200 placeholder:text-slate-600 transition focus:border-cyan-200/30 focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={isRunning || !input.trim() || !sessionId}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg bg-cyan-200/10 p-2 text-cyan-100 transition hover:bg-cyan-200/20 disabled:opacity-40"
          >
            {isRunning ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
          </button>
        </div>
      </form>
    </aside>
  );
}
