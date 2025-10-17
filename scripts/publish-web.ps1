Param(
  [string]$Remote,
  [string]$Branch = "main",
  [string]$Message = "Publish web demo to docs/",
  [switch]$DryRun
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Write-Section($text) { Write-Host "`n=== $text ===`n" -ForegroundColor Cyan }

$root = Resolve-Path (Join-Path $PSScriptRoot '..')
$web  = Join-Path $root 'web'
$docs = Join-Path $root 'docs'

if (-not (Test-Path $web)) { throw "Missing folder: $web" }
New-Item -ItemType Directory -Path $docs -Force | Out-Null

Write-Section "Sync web/ -> docs/"
Get-ChildItem -Recurse -Force $docs | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
Copy-Item -Recurse -Force (Join-Path $web '*') $docs
New-Item -ItemType File -Path (Join-Path $docs '.nojekyll') -Force | Out-Null

Write-Section "Git init/commit"
Set-Location $root
if (-not (Test-Path (Join-Path $root '.git'))) {
  git init | Out-Null
}

git add .
if ($LASTEXITCODE -ne 0) { throw "git add failed" }

git commit -m $Message --allow-empty | Out-Null
if ($LASTEXITCODE -ne 0) { throw "git commit failed" }

git branch -M $Branch | Out-Null

if ($Remote) {
  $hasRemote = git remote | Select-String -SimpleMatch 'origin' -Quiet
  if (-not $hasRemote) {
    git remote add origin $Remote
  } else {
    git remote set-url origin $Remote
  }
}

if ($DryRun) {
  Write-Host "Dry run: skipping push" -ForegroundColor Yellow
  exit 0
}

Write-Section "Push"
git push -u origin $Branch
if ($LASTEXITCODE -ne 0) { throw "git push failed (check auth/remote)" }

Write-Host "Done. Enable GitHub Pages for branch $Branch, folder /docs." -ForegroundColor Green

