Param(
  [switch]$SkipDeploy
)

function Write-Section($text) {
  Write-Host "`n=== $text ===`n" -ForegroundColor Cyan
}

function Pause-Demo($message = "Press Enter to continue...") {
  Read-Host $message | Out-Null
}

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

Clear-Host
Write-Section "Sentient Seal – Demo Runner"

# 1) Offline demo (no chain)
Write-Section "Part 1: Offline proof (attestation skipped)"
try {
  pnpm --filter scripts run offline:js
} catch {
  Write-Warning "Offline demo failed. Ensure dependencies are installed: pnpm i"
  throw
}

Pause-Demo "Take screenshot of PASS/FAIL and Metrics. Press Enter to continue..."

# 2) E2E demo (local anvil + deploy + attested run)
# Auto-skip if Foundry is not available on PATH
$hasAnvil = Get-Command anvil -ErrorAction SilentlyContinue
$hasForge = Get-Command forge -ErrorAction SilentlyContinue
if (-not $hasAnvil -or -not $hasForge) {
  Write-Section "Part 2: On-chain attestation (skipped)"
  Write-Warning "Foundry (anvil/forge) not detected on PATH. Skipping on-chain steps."
  Write-Host "Install later with:" -ForegroundColor Yellow
  Write-Host "  powershell -ExecutionPolicy Bypass -File scripts\install-foundry.ps1" -ForegroundColor Yellow
  Write-Host "Then rerun:  pnpm contracts:deploy  and  pnpm e2e" -ForegroundColor Yellow
  Write-Section "Demo complete (offline-only)"
  return
}

Write-Section "Part 2: On-chain attestation"

# Check circuit artifacts
$buildDir = Join-Path $PSScriptRoot '..' | Resolve-Path | ForEach-Object { Join-Path $_ 'circuits\build' }
$wasm = Join-Path $buildDir 'TradeCompliance.wasm'
$zkey = Join-Path $buildDir 'TradeCompliance.zkey'
if (-not (Test-Path $wasm) -or -not (Test-Path $zkey)) {
  Write-Host "Circuit artifacts missing. Building..." -ForegroundColor Yellow
  pnpm circuits:build
}

if (-not $SkipDeploy) {
  Write-Section "Deploying contracts with Foundry"
  try {
    pnpm contracts:deploy
  } catch {
    Write-Warning "Deployment failed. Ensure Foundry is installed and anvil/forge on PATH."
    throw
  }
  Pause-Demo "Take screenshot of deploy addresses. Press Enter to continue..."
}

Write-Section "Running end-to-end attested demo"
pnpm e2e

Pause-Demo "Take screenshot showing Attestation submitted + Metrics. Press Enter to finish..."

Write-Section "Demo complete"

