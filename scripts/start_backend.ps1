# Windows PowerShell script to start Axiom backend
Set-Location $PSScriptRoot\..\backend

if (-not (Test-Path .venv)) {
    python -m venv .venv
}

.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt --quiet
uvicorn app.main:app --host 127.0.0.1 --port 8741 --reload
