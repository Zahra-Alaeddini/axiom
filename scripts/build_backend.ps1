$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$Backend = Join-Path $Root "backend"
Set-Location $Backend

if (-not (Test-Path ".venv\Scripts\python.exe")) {
  py -3.11 -m venv .venv
}
$Python = Join-Path $Backend ".venv\Scripts\python.exe"
& $Python -m pip install --upgrade pip
if ($LASTEXITCODE -ne 0) { throw "pip upgrade failed" }
& $Python -m pip install -r requirements.txt pyinstaller
if ($LASTEXITCODE -ne 0) { throw "Backend dependency installation failed" }

# Build a self-contained local analysis engine. It is intentionally packaged
# separately from the Tauri shell so scientific Python dependencies stay isolated.
& $Python -m PyInstaller --noconfirm --clean --onefile --name axiom-backend `
  --collect-all scanpy --collect-all anndata --collect-all h5py `
  --collect-all igraph --collect-all leidenalg --collect-all plotly `
  --collect-all umap --collect-all numba --collect-all llvmlite `
  --collect-all reportlab --collect-all matplotlib --collect-all scipy `
  --collect-all sklearn --collect-all pandas --collect-all numpy `
  --hidden-import=uvicorn.logging --hidden-import=uvicorn.loops `
  --hidden-import=uvicorn.loops.auto --hidden-import=uvicorn.protocols `
  --hidden-import=uvicorn.protocols.http --hidden-import=uvicorn.protocols.websockets `
  --hidden-import=uvicorn.lifespan --hidden-import=uvicorn.lifespan.on `
  --collect-submodules app `
  --copy-metadata scanpy --copy-metadata anndata --copy-metadata numpy `
  --copy-metadata scipy --copy-metadata pandas --copy-metadata igraph `
  --copy-metadata leidenalg `
  run_backend.py
if ($LASTEXITCODE -ne 0) { throw "PyInstaller failed" }

Write-Host "Backend bundle created at backend\dist\axiom-backend.exe"
