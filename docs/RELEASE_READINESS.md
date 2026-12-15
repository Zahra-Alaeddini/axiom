# Axiom 0.4.1 — Desktop release readiness

## Delivered in this build

- Tauri 2 desktop shell configuration for Windows NSIS and MSI installers.
- Windows build scripts that package the Python API and scientific dependencies into a PyInstaller executable before bundling the desktop shell.
- Local application data directory under the operating system's per-user application-data location.
- SQLite-backed project metadata, session history, timestamps, and project listing/rename/delete APIs.
- AnnData file path persistence, atomic save of processed AnnData after each completed analysis step, and lazy dataset reload after an application restart.
- HTML and PDF project activity reports, generated locally.
- Landing-page project library and in-workspace report export actions.
- Tauri Content Security Policy restricted to the local app and loopback analysis API.

## Build a Windows installer

Prerequisites: Windows 10/11, Python 3.11, Node.js 18+, Rust stable, Microsoft C++ Build Tools, and WebView2 Runtime.

From PowerShell at the repository root:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\scripts\build_windows.ps1
```

The script creates `backend/dist/axiom-backend.exe`, then runs the Tauri release bundler. Installer artifacts are written to `src-tauri/target/release/bundle/nsis` and `.../msi`.

For development, run the FastAPI backend and Vite frontend separately as described in README.md. The desktop shell falls back to the local Python environment when no packaged backend executable is present.

## Data layout and lifecycle

- Project database: `%LOCALAPPDATA%\\com.axiom.workstation\\data\\axiom_projects.sqlite3` (resolved by Tauri's app-local-data directory).
- Dataset files: the same app-local data directory under `data/<project-id>/`.
- Cache: app-local `cache/` directory.
- Removing a project through the API preserves its dataset by default; pass `delete_data=true` only when the user explicitly chooses to remove both project metadata and source data.
- The backend stores project metadata and activity records in SQLite. Large AnnData objects remain in `.h5ad` files rather than SQLite.

## Validation still required on a Windows release machine

- Run the full PyInstaller packaging script with the selected Python version and confirm dynamic imports for Scanpy, igraph, Leiden, HDF5, and plotting dependencies.
- Run `npm run tauri:build` and test both NSIS and MSI installers on a clean Windows 10/11 machine.
- Verify backend startup, graceful shutdown, port conflict handling, WebView2 compatibility, and Windows Defender false-positive behavior.
- Exercise upload, restart, project restoration, lazy AnnData reload, agent execution, and report export using representative small and large `.h5ad` datasets.
- Add signed code releases, update delivery, crash reporting with user consent, automated backups, and a migration policy before general commercial distribution.

## Scientific and security boundaries

Axiom is research software, not a clinically validated diagnostic device. Reports describe recorded project metadata and workflow events; they do not certify biological validity. Validate each analysis method and parameterization against appropriate controls and reference datasets before publication or commercial claims. Local-only networking reduces exposure but does not replace a security review, dependency scanning, signed installers, and threat modeling.


## 0.4.1 additions

- Per-run reproducibility manifests for direct analysis and workflow steps.
- Project-scoped Workflow Builder persistence and sequential execution.
- Versioned ZIP project backup/restore with SHA-256 validation and safe archive path checks.
- Demo/Full build profiles with backend-enforced evaluation limits and separate Windows install identities.
- Persian Windows build/distribution guide: `docs/BUILD_AND_DISTRIBUTION_FA.md`.

The Demo build is not DRM. Online license issuance, payment processing, activation management, installer signing and secure update delivery remain separate release requirements.
