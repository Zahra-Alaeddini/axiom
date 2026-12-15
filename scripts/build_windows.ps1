param(
  [ValidateSet("Demo", "Full")][string]$Edition = "Full"
)
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root
$editionLower = $Edition.ToLowerInvariant()
$releaseDir = Join-Path $Root "release\$editionLower"
if (Test-Path $releaseDir) { Remove-Item $releaseDir -Recurse -Force }
New-Item -ItemType Directory -Force -Path $releaseDir | Out-Null

Write-Host "Building Axiom $Edition edition..." -ForegroundColor Cyan

# Embed edition policy into the Python executable at build time.
$editionFile = Join-Path $Root "backend\app\edition.py"
if ($Edition -eq "Demo") {
@'
EDITION = "demo"
DEMO_MAX_PROJECTS = 1
DEMO_MAX_UPLOAD_MB = 100
DEMO_MAX_WORKFLOW_STEPS = 2
'@ | Set-Content -Encoding UTF8 $editionFile
} else {
@'
EDITION = "full"
DEMO_MAX_PROJECTS = 0
DEMO_MAX_UPLOAD_MB = 8192
DEMO_MAX_WORKFLOW_STEPS = 20
'@ | Set-Content -Encoding UTF8 $editionFile
}

# Give the Demo installer a distinct Windows app identity so both editions can coexist.
$configPath = Join-Path $Root "src-tauri\tauri.conf.json"
$configBackup = Join-Path $env:TEMP "axiom-tauri-conf-$PID.json"
Copy-Item $configPath $configBackup -Force
try {
  $config = Get-Content $configPath -Raw | ConvertFrom-Json
  if ($Edition -eq "Demo") {
    $config.productName = "Axiom Demo"
    $config.identifier = "com.axiom.workstation.demo"
    $config.app.windows[0].title = "Axiom Demo — Single-Cell Workstation"
  } else {
    $config.productName = "Axiom"
    $config.identifier = "com.axiom.workstation"
    $config.app.windows[0].title = "Axiom — Single-Cell Workstation"
  }
  $config | ConvertTo-Json -Depth 100 | Set-Content -Encoding UTF8 $configPath

  Write-Host "[1/3] Building Python analysis engine..."
  & (Join-Path $PSScriptRoot "build_backend.ps1")
  if ($LASTEXITCODE -ne 0) { throw "Python backend packaging failed with exit code $LASTEXITCODE" }

  Write-Host "[2/3] Installing frontend and Tauri dependencies..."
  npm install
  if ($LASTEXITCODE -ne 0) { throw "Root npm install failed" }
  npm install --prefix frontend
  if ($LASTEXITCODE -ne 0) { throw "Frontend npm install failed" }

  Write-Host "[3/3] Building Windows installers..."
  npm run tauri:build
  if ($LASTEXITCODE -ne 0) { throw "Tauri build failed" }

  $bundle = Join-Path $Root "src-tauri\target\release\bundle"
  foreach ($kind in @("nsis", "msi")) {
    $source = Join-Path $bundle $kind
    if (Test-Path $source) { Copy-Item (Join-Path $source "*") $releaseDir -Recurse -Force }
  }
  Write-Host "Build complete. $Edition installers copied to: $releaseDir" -ForegroundColor Green
}
finally {
  Copy-Item $configBackup $configPath -Force
  Remove-Item $configBackup -Force -ErrorAction SilentlyContinue
}
