# Axiom Architecture

## Overview

Axiom is a **local-first, agent-based desktop workstation** for single-cell analysis.

```
┌──────────────────────────────────────────────────────────────┐
│                     Tauri Desktop Shell                      │
│  (Rust — window, lifecycle, starts/stops Python sidecar)     │
└───────────────────────────┬──────────────────────────────────┘
                            │
┌───────────────────────────▼──────────────────────────────────┐
│                     React Frontend                           │
│  Dark UI · Drag&Drop · Live Agent Logs · Cmd+K               │
└───────────────────────────┬──────────────────────────────────┘
                            │ HTTP + SSE  (127.0.0.1:8741)
┌───────────────────────────▼──────────────────────────────────┐
│                   FastAPI Backend (Python)                   │
│                                                              │
│  ┌─────────────────┐     ┌────────────────────────────────┐  │
│  │  Orchestrator   │────►│  Computational Agents          │  │
│  │  + Ollama LLM   │     │  QC · Normalize · Reduce ·     │  │
│  │  (fallback OK)  │     │  Cluster · Markers · Viz       │  │
│  └─────────────────┘     └────────────────────────────────┘  │
│                                                              │
│  scanpy · anndata · leidenalg · plotly                       │
└──────────────────────────────────────────────────────────────┘
```

## Key Flows

### 1. Load Data
User drops .h5ad → Frontend creates session (if needed) → POST /data/upload/{session_id} → DataService loads AnnData into memory cache.

### 2. Natural Language Analysis
User types request → POST /agents/run (SSE) → Orchestrator calls Ollama for plan → executes agents sequentially → streams each step back to UI.

### 3. Sidecar Lifecycle
Tauri `setup` spawns `python -m uvicorn ...` using the project venv if present. On window close the child process is killed.

## Agents

| Agent       | Responsibility                              |
|-------------|---------------------------------------------|
| orchestrator| LLM (or keyword) planning                   |
| qc          | Cell/gene filtering, mito%, QC metrics      |
| normalize   | Normalize, log1p, HVG, scale                |
| reduce      | PCA → Neighbors → UMAP                      |
| cluster     | Leiden clustering                           |
| markers     | Rank genes / differential expression        |
| visualize   | Plotly JSON for frontend                    |

## 16GB RAM Notes

- Default model: `qwen2.5:7b`
- `n_jobs=4` in config
- Keyword fallback if Ollama is slow/unavailable
- In-memory AnnData cache (for larger datasets consider backed mode later)


## Desktop persistence and report layer (0.4.1)

The Tauri shell starts the bundled FastAPI executable and supplies the operating system's per-user application-data directory through `AXIOM_DATA_DIR`, `AXIOM_CACHE_DIR`, and `AXIOM_DATABASE_PATH`. The backend stores project records, metadata, and compact agent activity history in SQLite (`projects` table). Dataset bytes are not copied into SQLite: each project's `.h5ad` file remains in its project data folder. `DataService` lazily reloads an AnnData object from the persisted file path when a process restart has cleared the in-memory cache.

The project API supports create, list, open, rename, and delete. Project deletion preserves source data unless `delete_data=true` is explicitly supplied. The report API renders the saved dataset summary and workflow activity as HTML or PDF using ReportLab. The desktop frontend exposes a local project library and PDF/HTML export controls.

Windows release packaging is a two-stage build: `scripts/build_backend.ps1` creates `backend/dist/axiom-backend.exe` with PyInstaller, then Tauri bundles that executable into NSIS and MSI installers. The build scripts are Windows-specific and must be run on a Windows release machine.


## Reproducibility, workflows and backup (0.4.1)

Each direct analysis run, natural-language agent step, and Workflow Studio step records a manifest containing input dataset SHA-256, analysis request/parameters, configured random seed, selected scientific package versions, Python/platform details, timestamps and Axiom version. After each completed analysis step, the current in-memory AnnData object is atomically written back to the project's `.h5ad` file and its current SHA-256 is refreshed. Workflow definitions are stored in the project's metadata. Project backup is a versioned ZIP containing the project metadata/history/workflows and current AnnData state with a SHA-256 checksum; restore validates archive paths and checksum before registering a new project.

## Editions

The build script writes `backend/app/edition.py` before packaging. The Demo backend enforces one project, 100 MB upload, selected agent restrictions, and a two-step workflow cap. Backup/restore and marker discovery are Full-only. The Demo and Full installers use different Tauri identifiers so they can coexist. This is a build-time product gate, not tamper-resistant licensing.
