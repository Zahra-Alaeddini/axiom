import { create } from "zustand";

interface AgentLog {
  agent: string;
  status: string;
  message: string;
  timestamp: number;
  data?: any;
}

interface SessionState {
  sessionId: string | null;
  sessionName: string;
  status: "idle" | "running" | "error" | "loading";
  backendOnline: boolean;
  nObs: number | null;
  nVars: number | null;
  activeAgents: string[];
  agentLogs: AgentLog[];
  lastError: string | null;
  plots: Record<string, any>;

  setSession: (id: string, name: string) => void;
  setDataInfo: (nObs: number, nVars: number) => void;
  setStatus: (status: SessionState["status"]) => void;
  setBackendOnline: (online: boolean) => void;
  addAgentLog: (log: Omit<AgentLog, "timestamp">) => void;
  clearLogs: () => void;
  setError: (msg: string | null) => void;
  setPlots: (plots: Record<string, any>) => void;
  reset: () => void;
}

const initial = {
  sessionId: null as string | null,
  sessionName: "Untitled",
  status: "idle" as const,
  backendOnline: false,
  nObs: null as number | null,
  nVars: null as number | null,
  activeAgents: [] as string[],
  agentLogs: [] as AgentLog[],
  lastError: null as string | null,
  plots: {} as Record<string, any>,
};

export const useSessionStore = create<SessionState>((set) => ({
  ...initial,

  setSession: (id, name) => set({ sessionId: id, sessionName: name, lastError: null }),
  setDataInfo: (nObs, nVars) => set({ nObs, nVars }),
  setStatus: (status) => set({ status }),
  setBackendOnline: (online) => set({ backendOnline: online }),
  addAgentLog: (log) =>
    set((state) => ({
      agentLogs: [...state.agentLogs, { ...log, timestamp: Date.now() }],
    })),
  clearLogs: () => set({ agentLogs: [] }),
  setError: (msg) => set({ lastError: msg, status: msg ? "error" : "idle" }),
  setPlots: (plots) => set({ plots }),
  reset: () => set({ ...initial, backendOnline: true }),
}));
