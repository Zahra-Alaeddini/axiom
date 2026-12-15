# Axiom 0.4.1 — Single-Cell Analysis Workstation

**Local-first desktop workstation for agent-assisted single-cell RNA-seq analysis.**

Axiom combines a Tauri desktop shell, React/TypeScript interface, FastAPI scientific engine, Scanpy/AnnData processing, and optional local Ollama orchestration.

## Product capabilities

- Import `.h5ad` / `.h5` AnnData datasets.
- Run QC, normalization, dimensionality reduction, Leiden clustering, marker discovery, and visualization agents.
- Orchestrate analysis using natural language with a local Ollama model (keyword fallback is available).
- Maintain a local project library with persistent SQLite metadata and session history.
- Persist processed AnnData state after each completed analysis step and export reproducibility manifests as JSON.
- Restore project metadata after restarting Axiom; AnnData files are lazily reloaded from local storage when an analysis needs them.
- Export project activity reports to PDF and standalone HTML.
- Run as a Windows desktop application with an embedded Python backend.

## Edition builds: Demo and Full

The same codebase can produce two Windows installers. Demo has a one-project limit, a 100 MB upload limit, selected analysis agents, and workflows capped at two steps. Full unlocks marker discovery, project backup/restore, and workflows up to 20 steps; the packaged desktop upload limit defaults to 8 GB. Both editions share the same per-user Axiom data directory so trial projects remain available after upgrading. Build commands:

```powershell
.\scripts\build_windows.ps1 -Edition Demo
.\scripts\build_windows.ps1 -Edition Full
```

Artifacts are copied to `release/demo/` and `release/full/`. The editions use different Windows application identifiers and can be installed side by side. See `docs/BUILD_AND_DISTRIBUTION_FA.md` for the Persian step-by-step build and release guide.

## Windows desktop build

### Requirements

- Windows 10/11, Python 3.11, Node.js 18+, Rust stable, Microsoft C++ Build Tools.
- WebView2 Runtime (normally present on supported Windows 10/11 systems).
- Optional: Ollama with `ollama pull qwen2.5:7b` for local LLM planning.

### Build installers

Open PowerShell in the repository root:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\scripts\build_windows.ps1
```

This first creates a self-contained Python backend using PyInstaller, then builds Tauri NSIS and MSI installers. Outputs are placed under `src-tauri/target/release/bundle/`.

### Development mode

Backend:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python run_backend.py
```

Frontend (another terminal):

```powershell
cd frontend
npm install
npm run dev
```

Desktop shell (after dependencies are installed):

```powershell
cd ..
npm install
npm run tauri:dev
```

## Local storage

In the packaged Windows desktop app, both Demo and Full use the shared per-user directory `%LOCALAPPDATA%\Axiom\data`, not a folder beside the installer. Project metadata and workflow activity live in `data/axiom_projects.sqlite3`; current AnnData files live under `data/<project-id>/`. Each completed analysis step atomically updates the project's `.h5ad` file. The cache is stored in `%LOCALAPPDATA%\Axiom\cache`. Uninstalling the application should not be treated as a backup strategy: copy the Axiom data directory before reinstalling Windows or moving to another computer.

## Project documentation

- `docs/ARCHITECTURE.md` — architecture and component responsibilities.
- `docs/RELEASE_READINESS.md` — installer workflow, storage lifecycle, validation and release checklist.

## Important scope note

Axiom is research software. It is not a clinically validated diagnostic device. Scientific conclusions require independent review and validation on suitable datasets.
