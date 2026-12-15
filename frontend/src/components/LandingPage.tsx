import {
  ArrowRight, Atom, BrainCircuit, BarChart3, Check, ChevronRight,
  Dna, FileUp, FlaskConical, GitBranch, Layers3, Microscope, Network,
  Orbit, ShieldCheck, Sparkles, Zap, Menu, X, LockKeyhole, ArrowUpRight, FolderOpen, Pencil, Trash2
} from "lucide-react";
import { useState } from "react";

type Project = { id: string; name: string; status: string; metadata?: Record<string, any>; updated_at?: string };
function FolderOpenIcon() { return <FolderOpen size={18}/>; }

type Props = { onLaunch: () => void; backendOnline: boolean; edition?: "demo" | "full"; projects?: Project[]; onOpenProject?: (id: string) => void; onRenameProject?: (id: string, name: string) => void; onDeleteProject?: (id: string, name: string) => void };

const features = [
  { icon: ShieldCheck, title: "Quality control", desc: "Inspect and filter low-quality cells, genes and mitochondrial outliers.", tag: "QC" },
  { icon: FlaskConical, title: "Normalization", desc: "Normalize counts, apply log transformation and identify highly variable genes.", tag: "HVG" },
  { icon: Orbit, title: "Dimensionality reduction", desc: "Move from PCA and neighborhood graphs to a UMAP embedding.", tag: "PCA → UMAP" },
  { icon: Network, title: "Cell clustering", desc: "Discover cell communities with Leiden clustering and adjustable resolution.", tag: "LEIDEN" },
  { icon: Dna, title: "Marker discovery", desc: "Rank differentially expressed marker genes across identified clusters.", tag: "DEG" },
  { icon: BarChart3, title: "Visual exploration", desc: "Generate visual summaries and explore the structure of your dataset.", tag: "PLOTS" },
];

const agents = [
  ["01", "Quality Control", "qc"],
  ["02", "Normalization", "normalize"],
  ["03", "Dimensionality Reduction", "reduce"],
  ["04", "Clustering", "cluster"],
  ["05", "Marker Genes", "markers"],
  ["06", "Visualization", "visualize"],
];

export function LandingPage({ onLaunch, backendOnline, edition = "full", projects = [], onOpenProject, onRenameProject, onDeleteProject }: Props) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const closeMenu = () => setMobileMenuOpen(false);
  return (
    <div className="axiom-landing min-h-screen overflow-hidden">
      <div className="landing-grid" />
      <header className="landing-header sticky top-0 z-30 mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-10">
        <a href="#" className="flex items-center gap-3 no-underline text-white">
          <div className="brand-mark"><Atom size={22} strokeWidth={1.8} /></div>
          <span className="text-xl font-semibold tracking-tight">axiom<span className="text-cyan-300">.</span></span>
          <span className="ml-2 hidden rounded-full border border-white/10 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[.18em] text-slate-400 sm:inline-flex">Single-cell studio</span>
          {edition === "demo" && <span className="rounded-full border border-amber-300/20 bg-amber-300/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-amber-200">Demo</span>}
        </a>
        <nav className="hidden items-center gap-8 text-sm text-slate-400 md:flex" aria-label="Main navigation">
          <a href="#capabilities" className="transition hover:text-white">Platform</a>
          <a href="#workflow" className="transition hover:text-white">Workflow</a>
          <a href="#architecture" className="transition hover:text-white">Technology</a>
          <a href="#data-control" className="transition hover:text-white">Data control</a>
        </nav>
        <div className="flex items-center gap-2">
          <span className={`hidden items-center gap-2 rounded-full border px-3 py-2 text-[10px] sm:inline-flex ${backendOnline ? "border-emerald-400/20 bg-emerald-400/[.06] text-emerald-300" : "border-amber-400/20 bg-amber-400/[.05] text-amber-200"}`}><span className={`h-1.5 w-1.5 rounded-full ${backendOnline ? "bg-emerald-300" : "bg-amber-300"}`}/>{backendOnline ? "Local engine online" : "Engine offline"}</span>
          <button onClick={onLaunch} className="launch-button compact">Open workspace <ArrowRight size={15} /></button>
          <button className="mobile-menu-toggle md:hidden" aria-label={mobileMenuOpen ? "Close navigation" : "Open navigation"} aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen(v => !v)}>{mobileMenuOpen ? <X size={19}/> : <Menu size={19}/>}</button>
        </div>
        {mobileMenuOpen && <nav className="mobile-nav md:hidden" aria-label="Mobile navigation"><a href="#capabilities" onClick={closeMenu}>Platform</a><a href="#workflow" onClick={closeMenu}>Workflow</a><a href="#architecture" onClick={closeMenu}>Technology</a><a href="#data-control" onClick={closeMenu}>Data control</a></nav>}
      </header>

      <main className="relative z-10">
        <section className="mx-auto grid max-w-7xl items-center gap-14 px-6 pb-24 pt-12 lg:grid-cols-[1.05fr_.95fr] lg:px-10 lg:pb-32 lg:pt-20">
          <div>
            <div className="eyebrow"><span className="eyebrow-pulse" /> LOCAL-FIRST · AI-ASSISTED SINGLE-CELL ANALYSIS</div>
            <h1 className="mt-7 max-w-3xl text-5xl font-semibold leading-[1.08] tracking-[-.055em] text-white sm:text-6xl lg:text-[4.5rem]">
              Make sense of<br />
              <span className="hero-gradient">every single cell.</span>
            </h1>
            <p className="mt-7 max-w-xl text-base leading-8 text-slate-400 sm:text-lg">
              A focused analysis workspace for single-cell RNA-seq. Bring your AnnData file, orchestrate specialist agents, and move from raw counts to biological insight.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <button onClick={onLaunch} className="launch-button">
                Launch Axiom <ArrowRight size={17} />
              </button>
              <a href="#capabilities" className="secondary-button">
                Explore capabilities <ChevronRight size={16} />
              </a>
            </div>
            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-slate-500">
              <span className="flex items-center gap-2"><ShieldCheck size={14} className="text-teal-300" /> Local-first processing</span>
              <span className="flex items-center gap-2"><BrainCircuit size={14} className="text-cyan-300" /> Ollama-powered agent brain</span>
              <span className="flex items-center gap-2"><FileUp size={14} /> AnnData · .h5ad</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[570px]">
            <div className="visual-glow" />
            <div className="science-orbit orbit-one" /><div className="science-orbit orbit-two" />
            <div className="dashboard-preview">
              <div className="preview-topbar">
                <div className="flex items-center gap-2"><span className="preview-dot" /><span className="text-xs font-medium text-slate-300">AXIOM / ANALYSIS WORKSPACE</span></div>
                <span className="text-[10px] tracking-wider text-slate-600">ILLUSTRATIVE DEMO</span>
              </div>
              <div className="preview-content">
                <div className="flex items-start justify-between">
                  <div><p className="text-[10px] uppercase tracking-[.2em] text-slate-500">Dataset overview</p><p className="mt-2 text-xl font-semibold text-white">PBMC reference</p><p className="mt-1 text-xs text-slate-500">Example dataset · not a live analysis</p></div>
                  <span className="rounded-full border border-slate-400/20 bg-slate-400/10 px-2.5 py-1 text-[10px] text-slate-300">SAMPLE VIEW</span>
                </div>
                <div className="mt-6 grid grid-cols-3 gap-2">
                  {[["CELLS","8,412"],["GENES","19,763"],["AGENTS","06"]].map(([label,value]) => <div key={label} className="preview-stat"><span>{label}</span><strong>{value}</strong></div>)}
                </div>
                <div className="mt-5 rounded-xl border border-white/[.07] bg-[#0b1421] p-3">
                  <div className="mb-3 flex items-center justify-between"><span className="text-xs font-medium text-slate-300">UMAP embedding</span><span className="text-[10px] text-slate-600">2D · Leiden</span></div>
                  <div className="umap-art">
                    {Array.from({length:78},(_,i) => <i key={i} style={{left:`${8+((i*37)%83)}%`,top:`${10+((i*53+i*i*3)%78)}%`,opacity:.45+((i*7)%50)/100,transform:`scale(${.65+((i*11)%60)/100})`}} className={`umap-point p${i%6}`} />)}
                    <div className="umap-label l1">0</div><div className="umap-label l2">1</div><div className="umap-label l3">2</div>
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-3 rounded-xl border border-cyan-300/10 bg-cyan-300/[.045] p-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-300/10 text-cyan-200"><Sparkles size={16} /></div>
                  <div className="min-w-0 flex-1"><p className="text-xs font-medium text-slate-200">Agent orchestration</p><p className="mt-1 truncate text-[10px] text-slate-500">QC → Normalize → UMAP → Cluster → Markers</p></div>
                  <span className="text-[10px] text-teal-300">READY</span>
                </div>
              </div>
            </div>
            <div className="float-chip chip-a"><span className="chip-icon"><GitBranch size={15}/></span><span><b>6 specialist agents</b><small>Coordinated analysis</small></span></div>
            <div className="float-chip chip-b"><span className="chip-icon teal"><Zap size={15}/></span><span><b>Local by design</b><small>Your data stays on-device</small></span></div>
          </div>
        </section>

        <section className="border-y border-white/[.06] bg-white/[.018]">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-6 py-7 sm:grid-cols-4 lg:px-10">
            {[["01","Bring your data",".h5ad / AnnData"],["06","Specialist agents","Focused analysis tasks"],["01","Natural language","One place to orchestrate"],["LOCAL","Your environment","Ollama + Python backend"]].map(([n,t,d]) => <div key={t} className="flex flex-col gap-1"><span className="text-2xl font-semibold tracking-tight text-white">{n}</span><span className="text-sm font-medium text-slate-300">{t}</span><span className="text-xs text-slate-600">{d}</span></div>)}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-6 pt-10 lg:px-10">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><div className="section-kicker">LOCAL PROJECT LIBRARY</div><h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">Pick up where you left off.</h2><p className="mt-2 text-sm text-slate-500">Projects are stored locally and remain available after restarting Axiom.</p></div><button onClick={onLaunch} className="secondary-button">Create a project <ArrowRight size={14}/></button></div>
          {projects.length ? <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{projects.slice(0,6).map(project => <article key={project.id} className="group rounded-2xl border border-white/10 bg-white/[.025] p-5 transition hover:border-cyan-300/30 hover:bg-cyan-300/[.04]"><div className="flex items-center justify-between"><button onClick={() => onOpenProject?.(project.id)} className="rounded-lg bg-cyan-300/10 p-2 text-cyan-200" aria-label={`Open ${project.name}`}><FolderOpenIcon/></button><div className="flex items-center gap-2"><span className="text-[10px] uppercase tracking-widest text-slate-500">{project.status}</span><button onClick={() => onRenameProject?.(project.id, project.name)} className="rounded-md p-1.5 text-slate-500 hover:bg-white/10 hover:text-white" aria-label={`Rename ${project.name}`} title="Rename"><Pencil size={13}/></button><button onClick={() => onDeleteProject?.(project.id, project.name)} className="rounded-md p-1.5 text-slate-500 hover:bg-rose-400/10 hover:text-rose-300" aria-label={`Delete ${project.name}`} title="Delete project"><Trash2 size={13}/></button></div></div><button onClick={() => onOpenProject?.(project.id)} className="mt-4 block w-full text-left"><h3 className="truncate text-sm font-semibold text-slate-100">{project.name}</h3><p className="mt-1 text-xs text-slate-500">{Number(project.metadata?.n_obs || 0).toLocaleString()} cells · {Number(project.metadata?.n_vars || 0).toLocaleString()} genes</p><p className="mt-4 text-xs text-cyan-200">Open project <ArrowRight className="ml-1 inline" size={13}/></p></button></article>)}</div> : <div className="rounded-2xl border border-dashed border-white/10 bg-white/[.015] px-6 py-8 text-center text-sm text-slate-500">No saved projects yet. Launch Axiom to create your first analysis project.</div>}
        </section>

        <section id="capabilities" className="mx-auto max-w-7xl px-6 py-24 lg:px-10 lg:py-28">
          <div className="max-w-2xl"><div className="section-kicker">THE PLATFORM</div><h2 className="section-title">A complete path from<br/><span className="hero-gradient">counts to context.</span></h2><p className="section-copy">A practical single-cell RNA-seq workflow, organized into specialist tasks. Run supported steps from the workspace or ask the agent orchestrator to plan a sequence.</p></div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({icon:Icon,title,desc,tag},i) => <article key={title} className="feature-card"><div className="flex items-center justify-between"><div className="feature-icon"><Icon size={19}/></div><span className="feature-tag">{tag}</span></div><h3>{title}</h3><p>{desc}</p><div className="mt-5 flex items-center gap-2 text-[10px] font-medium uppercase tracking-[.16em] text-slate-600"><span className="h-px w-5 bg-cyan-400/40"/>{String(i+1).padStart(2,"0")} / 06</div></article>)}
          </div>
        </section>

        <section id="workflow" className="workflow-section">
          <div className="mx-auto max-w-7xl px-6 py-24 lg:px-10 lg:py-28">
            <div className="grid gap-12 lg:grid-cols-[.8fr_1.2fr]">
              <div><div className="section-kicker">HOW IT WORKS</div><h2 className="section-title">From upload<br/>to discovery.</h2><p className="section-copy">A straightforward workflow with a human in control. Choose a task or describe the analysis you need; Axiom plans and streams the work of its agents.</p><button onClick={onLaunch} className="launch-button mt-8">Start an analysis <ArrowRight size={16}/></button></div>
              <div className="agent-list">{agents.map(([num,name,key],i)=><div className="agent-row" key={key}><span className="agent-number">{num}</span><div className="agent-node">{i===0?<ShieldCheck size={16}/>:i===1?<FlaskConical size={16}/>:i===2?<Orbit size={16}/>:i===3?<Network size={16}/>:i===4?<Dna size={16}/>:<BarChart3 size={16}/>}</div><span className="flex-1 text-sm font-medium text-slate-200">{name}</span><span className="hidden text-[10px] uppercase tracking-[.15em] text-slate-600 sm:block">{key}</span><Check size={15} className="text-teal-300/70"/></div>)}</div>
            </div>
          </div>
        </section>

        <section id="data-control" className="mx-auto max-w-7xl px-6 pb-8 pt-16 lg:px-10 lg:pb-12 lg:pt-20">
          <div className="data-control-card">
            <div className="data-control-icon"><LockKeyhole size={21}/></div>
            <div className="min-w-0 flex-1"><div className="section-kicker">DATA CONTROL</div><h2 className="mt-3 text-2xl font-semibold tracking-tight text-white">Designed for local analysis.</h2><p className="mt-3 max-w-3xl text-sm leading-7 text-slate-400">The current application runs its API on the local machine and can use a locally hosted Ollama model. This architecture is intended to keep analysis within your environment; review your deployment configuration and any external integrations before processing sensitive research data.</p></div>
            <span className="data-control-tag">LOCAL-FIRST</span>
          </div>
        </section>

        <section id="architecture" className="mx-auto max-w-7xl px-6 py-24 lg:px-10">
          <div className="architecture-card">
            <div className="max-w-xl"><div className="section-kicker">BUILT FOR YOUR WORKFLOW</div><h2 className="mt-4 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Powerful analysis.<br/><span className="hero-gradient">A local-first foundation.</span></h2><p className="mt-5 text-sm leading-7 text-slate-400">Axiom combines a React interface, a FastAPI analysis service, Scanpy-based processing and an optional local language-model layer. The workspace brings these components together without hiding the underlying scientific workflow.</p><div className="mt-7 flex flex-wrap gap-2"><span className="stack-pill">React + TypeScript</span><span className="stack-pill">FastAPI</span><span className="stack-pill">Scanpy</span><span className="stack-pill">AnnData</span><span className="stack-pill">Ollama</span><span className="stack-pill">Tauri</span></div></div>
            <div className="architecture-visual"><div className="arch-node main"><Atom size={20}/><span>AXIOM</span><small>Analysis workspace</small></div><div className="arch-connect"/><div className="arch-children"><div><BrainCircuit/><b>Agent brain</b><small>Local LLM</small></div><div><Microscope/><b>Compute engine</b><small>Scanpy + Python</small></div><div><Layers3/><b>Data layer</b><small>AnnData object</small></div></div></div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-6 pb-24 lg:px-10">
          <div className="final-cta"><div className="cta-orb"><Atom size={26}/></div><div><p className="section-kicker">YOUR NEXT DISCOVERY STARTS HERE</p><h2 className="mt-3 text-3xl font-semibold tracking-tight text-white">Ready to explore your cells?</h2><p className="mt-3 text-sm text-slate-400">Open the workspace and load your first AnnData dataset.</p></div><button onClick={onLaunch} className="launch-button">Launch Axiom <ArrowRight size={17}/></button></div>
        </section>
      </main>
      <footer className="landing-footer border-t border-white/[.06] px-6 py-8"><div className="mx-auto flex max-w-7xl flex-col gap-5 sm:flex-row sm:items-center sm:justify-between lg:px-4"><div className="flex items-center gap-3"><div className="brand-mark small"><Atom size={17}/></div><div><div className="text-sm font-semibold text-slate-200">axiom<span className="text-cyan-300">.</span></div><div className="mt-1 text-[10px] text-slate-600">Single-cell analysis workstation</div></div></div><div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-500"><a href="#capabilities">Platform</a><a href="#workflow">Workflow</a><a href="#data-control">Data control</a><button onClick={onLaunch} className="inline-flex items-center gap-1 hover:text-cyan-200">Open workspace <ArrowUpRight size={12}/></button></div><div className="text-[10px] text-slate-600">© 2026 Axiom. Research software.</div></div></footer>
    </div>
  );
}
