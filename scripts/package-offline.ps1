<#
.SYNOPSIS
  Create a minimal offline demo zip that others can run with only Node.

.OUTPUT
  demo\offline-pack.zip
#>

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$root = Resolve-Path (Join-Path $PSScriptRoot '..')
$outDir = Join-Path $root 'demo'
$zipPath = Join-Path $outDir 'offline-pack.zip'

Write-Host "Building offline pack at $zipPath" -ForegroundColor Cyan
New-Item -ItemType Directory -Path $outDir -Force | Out-Null
Remove-Item -LiteralPath $zipPath -Force -ErrorAction SilentlyContinue

$files = @(
  'scripts/offline-demo.js',
  'agent/dist/wrapper.js',
  'agent/dist/tools.js',
  'circuits/build/TradeCompliance.wasm',
  'circuits/build/TradeCompliance.zkey'
)

$temp = Join-Path $env:TEMP ('seal-offline-' + [guid]::NewGuid())
New-Item -ItemType Directory -Path $temp | Out-Null

foreach ($rel in $files) {
  $src = Join-Path $root $rel
  if (-not (Test-Path $src)) { throw "Missing file: $rel" }
  $dest = Join-Path $temp $rel
  New-Item -ItemType Directory -Path (Split-Path -Parent $dest) -Force | Out-Null
  Copy-Item -Path $src -Destination $dest -Force
}

# Create zip
Add-Type -AssemblyName 'System.IO.Compression.FileSystem'
[System.IO.Compression.ZipFile]::CreateFromDirectory($temp, $zipPath)

Remove-Item -Recurse -Force $temp
Write-Host "Created: $zipPath" -ForegroundColor Green

