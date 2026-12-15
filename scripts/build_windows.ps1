
param(
  [ValidateSet("Demo", "Full")]
  [string]$Edition = "Full"
)

$ErrorActionPreference = "Stop"

# Resolve project root and ensure all commands run from it.
$Root = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $Root

$editionLower = $Edition.ToLowerInvariant()
$releaseDir = Join-Path $Root "release\$editionLower"

if (Test-Path $releaseDir) {
  Remove-Item $releaseDir -Recurse -Force
}

New-Item -ItemType Directory -Force -Path $releaseDir | Out-Null

Write-Host "Building Axiom $Edition edition..." -ForegroundColor Cyan
Write-Host "Project root: $Root" -ForegroundColor DarkGray

# Embed edition policy into the Python executable at build time.
$editionFile = Join-Path $Root "backend\app\edition.py"

if ($Edition -eq "Demo") {
@'
EDITION = "demo"
DEMO_MAX_PROJECTS = 1
DEMO_MAX_UPLOAD_MB = 100
DEMO_MAX_WORKFLOW_STEPS = 2
'@ | Set-Content -Encoding UTF8 $editionFile
}
else {
@'
EDITION = "full"
DEMO_MAX_PROJECTS = 0
DEMO_MAX_UPLOAD_MB = 8192
DEMO_MAX_WORKFLOW_STEPS = 20
'@ | Set-Content -Encoding UTF8 $editionFile
}

# Give the Demo installer a distinct Windows app identity.
$configPath = Join-Path $Root "src-tauri\tauri.conf.json"
$configBackup = Join-Path $env:TEMP "axiom-tauri-conf-$PID.json"

if (-not (Test-Path $configPath)) {
  throw "Tauri configuration not found: $configPath"
}

Copy-Item $configPath $configBackup -Force

try {
  $config = Get-Content $configPath -Raw | ConvertFrom-Json

  if ($Edition -eq "Demo") {
    $config.productName = "Axiom Demo"
    $config.identifier = "com.axiom.workstation.demo"
    $config.app.windows[0].title = "Axiom Demo — Single-Cell Workstation"
  }
  else {
    $config.productName = "Axiom"
    $config.identifier = "com.axiom.workstation"
    $config.app.windows[0].title = "Axiom — Single-Cell Workstation"
  }

  $config | ConvertTo-Json -Depth 100 | Set-Content -Encoding UTF8 $configPath

  # Step 1: Build Python backend.
  Write-Host "[1/3] Building Python analysis engine..." -ForegroundColor Cyan

  Set-Location -LiteralPath $Root

  & (Join-Path $PSScriptRoot "build_backend.ps1")

  if ($LASTEXITCODE -ne 0) {
    throw "Python backend packaging failed with exit code $LASTEXITCODE"
  }

  # IMPORTANT:
  # Backend build scripts may change the current working directory.
  # Explicitly return to project root before running npm.
  Set-Location -LiteralPath $Root

  # Validate required package manifests.
  if (-not (Test-Path (Join-Path $Root "package.json"))) {
    throw "Root package.json not found: $Root"
  }

  if (-not (Test-Path (Join-Path $Root "frontend\package.json"))) {
    throw "Frontend package.json not found: $Root\frontend"
  }

  # Step 2: Install frontend and Tauri dependencies.
  Write-Host "[2/3] Installing frontend and Tauri dependencies..." -ForegroundColor Cyan
  Write-Host "Working directory: $(Get-Location)" -ForegroundColor DarkGray

  npm install

  if ($LASTEXITCODE -ne 0) {
    throw "Root npm install failed with exit code $LASTEXITCODE"
  }

  Set-Location -LiteralPath $Root

  npm install --prefix (Join-Path $Root "frontend")

  if ($LASTEXITCODE -ne 0) {
    throw "Frontend npm install failed with exit code $LASTEXITCODE"
  }

  # Step 3: Build Windows installers.
  Set-Location -LiteralPath $Root

  Write-Host "[3/3] Building Windows installers..." -ForegroundColor Cyan

  npm run tauri:build

  if ($LASTEXITCODE -ne 0) {
    throw "Tauri build failed with exit code $LASTEXITCODE"
  }

  # Collect generated installers.
  $bundle = Join-Path $Root "src-tauri\target\release\bundle"

  foreach ($kind in @("nsis", "msi")) {
    $source = Join-Path $bundle $kind

    if (Test-Path $source) {
      Copy-Item (Join-Path $source "*") $releaseDir -Recurse -Force
    }
  }

  # Verify that an installer was actually generated.
  $installers = Get-ChildItem -Path $releaseDir -File -ErrorAction SilentlyContinue

  if (-not $installers) {
    throw "Build finished but no installer was found in $releaseDir"
  }

  Write-Host "Build complete. $Edition installers copied to: $releaseDir" -ForegroundColor Green

  Get-ChildItem $releaseDir -File | ForEach-Object {
    Write-Host "  $($_.Name)  ($([math]::Round($_.Length / 1MB, 2)) MB)"
  }
}
finally {
  # Always restore the original Tauri configuration.
  if (Test-Path $configBackup) {
    Copy-Item $configBackup $configPath -Force
    Remove-Item $configBackup -Force -ErrorAction SilentlyContinue
  }

  Set-Location -LiteralPath $Root
}
