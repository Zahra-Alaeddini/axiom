# Changelog

## 0.4.1 — Workspace UI refinement
- Redesigned the in-app dataset import experience with a guided workflow, clearer drop zone, and local-data messaging.
- Refined the project overview cards and embedding explorer presentation.
- Updated the sidebar and AI assistant panel with a more consistent visual hierarchy.
- Removed the “Local · Ollama · 16GB mode” footer label and replaced outdated status-bar branding.


## 0.4.0 — Demo / Full commercial packaging foundation

- Added per-run reproducibility manifests for direct analysis, natural-language agent runs, and Workflow Studio runs.
- Atomically persist updated AnnData state after each completed analysis step so project reopen and backup retain processed data.
- Added JSON export for reproducibility records and included reproducibility summaries in PDF/HTML reports.
- Added project-scoped Workflow Studio with save, list, delete, and sequential execution.
- Added versioned project ZIP backup/restore with dataset SHA-256 verification and archive path/size validation.
- Added Demo and Full edition build profiles with backend-enforced Demo limits.
- Added distinct Windows installer identities for Demo and Full while sharing `%LOCALAPPDATA%\Axiom\data` to preserve projects when upgrading.
- Added Persian Windows build and distribution guide.

## 0.3.0

- Introduced Tauri desktop shell, persistent SQLite project metadata, and PDF/HTML project reports.
