import { useCallback, useRef, useState } from "react";
import { useSessionStore } from "../stores/sessionStore";
import { createSession, uploadH5ad } from "../lib/api";
import {
  Upload, FileUp, Dna, BarChart3, Sparkles, CheckCircle2, Database,
  ArrowUpRight, Layers3, Workflow, ShieldCheck, Microscope, FileCheck2,
} from "lucide-react";
import Plot from "react-plotly.js";

export function MainCanvas() {
  const { sessionId, sessionName, nObs, nVars, plots, backendOnline, setSession, setDataInfo, setStatus, setError, reset } = useSessionStore();
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const processFile = useCallback(async (file: File) => {
    if (!/\.(h5ad|h5)$/i.test(file.name)) { setError("Only .h5ad files are supported"); return; }
    if (!backendOnline) { setError("Backend is offline"); return; }
    setUploading(true); setStatus("loading");
    try {
      let sid = sessionId;
      if (!sid) {
        const session = await createSession(file.name.replace(/\.(h5ad|h5)$/i, ""));
        reset(); setSession(session.id, session.name); sid = session.id;
      }
      const result = await uploadH5ad(sid, file);
      setDataInfo(result.n_obs, result.n_vars);
      setSession(sid, file.name.replace(/\.(h5ad|h5)$/i, ""));
      setStatus("idle"); setError(null);
    } catch (err: any) { setError(err.message || "Upload failed"); }
    finally { setUploading(false); setDragOver(false); }
  }, [sessionId, backendOnline, setSession, setDataInfo, setStatus, setError, reset]);

  const onFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]; if (file) void processFile(file); event.target.value = "";
  };
  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setDragOver(false); const file = e.dataTransfer.files?.[0]; if (file) void processFile(file);
  }, [processFile]);

  if (nObs === null || nObs === 0) {
    return (
      <main className="min-h-0 flex-1 overflow-auto p-4 md:p-7 axiom-workspace-main">
        <div className="mx-auto flex min-h-full max-w-[1120px] flex-col justify-center gap-6 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><div className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[.22em] text-cyan-300"><span className="h-1.5 w-1.5 rounded-full bg-teal-300 shadow-[0_0_10px_#5eead4]"/> Single-cell analysis workspace</div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-100 md:text-3xl">Start with your data.</h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">Bring an AnnData file into Axiom and turn raw single-cell measurements into an interpretable analysis.</p>
            </div>
            <div className="hidden items-center gap-2 rounded-full border border-white/[.08] bg-white/[.025] px-3 py-2 text-[11px] text-slate-400 sm:flex"><ShieldCheck size={14} className="text-teal-300"/> Your data stays on this device</div>
          </div>

          <section onDrop={onDrop} onDragOver={e => { e.preventDefault(); setDragOver(true); }} onDragLeave={() => setDragOver(false)}
            className={`upload-stage relative overflow-hidden rounded-2xl border transition-all duration-200 ${dragOver ? "border-cyan-300/70 bg-cyan-300/[.07] shadow-[0_0_55px_rgba(34,211,238,.10)]" : "border-cyan-200/15 bg-[#0d1a29] hover:border-cyan-200/30"}`}>
            <div className="pointer-events-none absolute inset-0 opacity-60" style={{backgroundImage:"radial-gradient(circle at 85% 15%, rgba(34,211,238,.12), transparent 30%), linear-gradient(rgba(148,163,184,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,.035) 1px, transparent 1px)",backgroundSize:"auto, 34px 34px, 34px 34px"}}/>
            <div className="relative grid gap-8 p-6 md:grid-cols-[1.15fr_.85fr] md:items-center md:p-9">
              <div>
                <div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl border border-cyan-200/20 bg-cyan-300/[.08] text-cyan-200 shadow-[0_10px_35px_rgba(34,211,238,.08)]">
                  {uploading ? <div className="h-6 w-6 animate-spin rounded-full border-2 border-cyan-200 border-t-transparent"/> : <Upload size={25}/>}
                </div>
                <p className="text-[10px] font-semibold uppercase tracking-[.2em] text-cyan-300">{uploading ? "Importing dataset" : "Dataset import"}</p>
                <h2 className="mt-2 text-xl font-semibold text-white md:text-2xl">{uploading ? "Preparing your AnnData…" : "Drop your .h5ad file here"}</h2>
                <p className="mt-2 max-w-md text-xs leading-6 text-slate-400">{uploading ? "Axiom is reading the file and preparing your project." : "Upload an AnnData dataset to begin quality control, dimensionality reduction, clustering and downstream discovery."}</p>
                {!uploading && <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button onClick={() => fileInputRef.current?.click()} disabled={!backendOnline} className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-teal-200 to-cyan-200 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-[0_8px_24px_rgba(45,212,191,.13)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(45,212,191,.2)] disabled:cursor-not-allowed disabled:opacity-40"><FileUp size={15}/> Browse files <ArrowUpRight size={14}/></button>
                  <span className="text-[10px] text-slate-500">Supported format: .h5ad</span>
                </div>}
                {!backendOnline && <p className="mt-4 text-[11px] text-amber-300">Local analysis engine is offline. Start the backend to import data.</p>}
                <input ref={fileInputRef} type="file" accept=".h5ad,.h5" className="hidden" onChange={onFileChange}/>
              </div>
              <div className="rounded-xl border border-white/[.08] bg-slate-950/35 p-5 backdrop-blur-sm">
                <div className="mb-4 flex items-center justify-between"><span className="text-xs font-semibold text-slate-200">A typical workflow</span><span className="rounded-md border border-teal-300/15 bg-teal-300/[.06] px-2 py-1 text-[9px] uppercase tracking-wider text-teal-200">4 stages</span></div>
                <div className="space-y-4">
                  {[
                    {icon:Database,title:"Import data",desc:"Load your AnnData object",n:"01"},
                    {icon:Microscope,title:"Quality control",desc:"Inspect cells and filter noise",n:"02"},
                    {icon:Layers3,title:"Explore structure",desc:"Normalize, embed and cluster",n:"03"},
                    {icon:Sparkles,title:"Discover biology",desc:"Find markers and interpret results",n:"04"},
                  ].map((item,i)=><div key={item.n} className="flex items-center gap-3">
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-cyan-200/10 bg-cyan-300/[.06] text-cyan-200"><item.icon size={16}/></div>
                    <div className="min-w-0 flex-1"><p className="text-xs font-medium text-slate-200">{item.title}</p><p className="mt-0.5 text-[10px] text-slate-500">{item.desc}</p></div>
                    <span className="font-mono text-[10px] text-slate-600">{item.n}</span>
                    {i<3 && <span className="sr-only">Next step</span>}
                  </div>)}
                </div>
                <div className="mt-5 border-t border-white/[.07] pt-4"><div className="flex items-center gap-2 text-[10px] text-slate-500"><FileCheck2 size={13} className="text-teal-300"/> Keep your original .h5ad file as a backup</div></div>
              </div>
            </div>
          </section>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/[.07] bg-white/[.02] p-4"><div className="mb-2 flex items-center gap-2 text-cyan-200"><Dna size={15}/><span className="text-[11px] font-semibold">AnnData native</span></div><p className="text-[10px] leading-5 text-slate-500">Work directly with the .h5ad format used across the single-cell ecosystem.</p></div>
            <div className="rounded-xl border border-white/[.07] bg-white/[.02] p-4"><div className="mb-2 flex items-center gap-2 text-violet-200"><Workflow size={15}/><span className="text-[11px] font-semibold">Reproducible workflows</span></div><p className="text-[10px] leading-5 text-slate-500">Run analysis steps in sequence and keep a record of the parameters used.</p></div>
            <div className="rounded-xl border border-white/[.07] bg-white/[.02] p-4"><div className="mb-2 flex items-center gap-2 text-teal-200"><ShieldCheck size={15}/><span className="text-[11px] font-semibold">Local-first workspace</span></div><p className="text-[10px] leading-5 text-slate-500">Your project is processed locally rather than uploaded to a hosted service.</p></div>
          </div>
        </div>
      </main>
    );
  }

  const stats = [
    {label:"Cells",value:nObs?.toLocaleString() ?? "—",detail:"Observations",icon:Dna,tone:"text-cyan-200",bg:"bg-cyan-300/[.07]"},
    {label:"Genes",value:nVars?.toLocaleString() ?? "—",detail:"Measured features",icon:BarChart3,tone:"text-blue-200",bg:"bg-blue-300/[.07]"},
    {label:"Embedding",value:plots.umap ? "Ready" : "Pending",detail:"UMAP representation",icon:Sparkles,tone:"text-violet-200",bg:"bg-violet-300/[.07]"},
    {label:"Analysis",value:plots.umap ? "Visualized" : "In progress",detail:"Analysis workspace",icon:CheckCircle2,tone:"text-teal-200",bg:"bg-teal-300/[.07]"},
  ];
  return (
    <main className="min-w-0 flex-1 overflow-auto p-4 md:p-7 axiom-workspace-main">
      <div className="mx-auto flex max-w-[1500px] flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><div className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[.2em] text-cyan-300"><span className="h-1.5 w-1.5 rounded-full bg-teal-300"/> Project overview</div><h1 className="text-2xl font-semibold tracking-tight text-slate-100">{sessionName || "Your dataset"}</h1><p className="mt-1 text-xs text-slate-500">A live overview of your single-cell analysis and results.</p></div>
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/15 bg-emerald-400/[.06] px-3 py-1.5 text-[10px] font-medium text-emerald-300"><CheckCircle2 size={13}/> Dataset loaded</span>
        </div>
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {stats.map(({label,value,detail,icon:Icon,tone,bg})=><div key={label} className="group rounded-xl border border-white/[.07] bg-gradient-to-br from-[#111e2d] to-[#0d1724] p-4 transition hover:border-cyan-200/20"><div className="flex items-center justify-between"><span className="text-[11px] text-slate-400">{label}</span><span className={`grid h-8 w-8 place-items-center rounded-lg ${bg} ${tone}`}><Icon size={15}/></span></div><div className="mt-3 text-2xl font-semibold tracking-tight text-slate-100">{value}</div><div className="mt-1 text-[10px] text-slate-600">{detail}</div></div>)}
        </div>
        <section className="overflow-hidden rounded-2xl border border-white/[.08] bg-[#0d1724] shadow-[0_18px_55px_rgba(0,0,0,.12)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[.07] px-5 py-4"><div><div className="flex items-center gap-2"><div className="grid h-8 w-8 place-items-center rounded-lg bg-cyan-300/[.07] text-cyan-200"><BarChart3 size={16}/></div><h2 className="text-sm font-semibold text-slate-100">Embedding explorer</h2></div><p className="mt-1 pl-10 text-[10px] text-slate-500">{plots.umap ? "Interactive UMAP · hover to inspect individual cells" : "Your dimensionality-reduction results will appear here"}</p></div>{plots.umap && <span className="rounded-md border border-cyan-200/15 bg-cyan-200/[.05] px-2.5 py-1 text-[10px] text-cyan-200">UMAP · 2D</span>}</div>
          {plots.umap ? <div className="h-[440px] w-full p-2 md:h-[600px] md:p-4"><Plot data={plots.umap.data} layout={{...plots.umap.layout,autosize:true,paper_bgcolor:"rgba(0,0,0,0)",plot_bgcolor:"rgba(0,0,0,0)",font:{color:"#a8b7c8",family:"DM Sans, sans-serif"},margin:{l:42,r:20,t:24,b:42}}} config={{responsive:true,displaylogo:false,scrollZoom:true}} useResizeHandler style={{width:"100%",height:"100%"}}/></div> : <div className="flex min-h-[360px] flex-col items-center justify-center px-6 py-12 text-center"><div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl border border-cyan-300/15 bg-cyan-300/[.06] text-cyan-200"><BarChart3 size={25}/></div><h3 className="text-base font-semibold text-slate-200">Your analysis canvas is ready</h3><p className="mt-2 max-w-md text-xs leading-6 text-slate-500">Use the agent workspace to run dimensionality reduction or a complete analysis. Your interactive UMAP visualization will appear here when it is ready.</p><div className="mt-5 flex flex-wrap justify-center gap-2">{["PCA","Neighbors","UMAP","Leiden"].map(x=><span key={x} className="rounded-md border border-white/[.08] bg-white/[.02] px-3 py-1.5 text-[10px] text-slate-400">{x}</span>)}</div></div>}
        </section>
      </div>
    </main>
  );
}
