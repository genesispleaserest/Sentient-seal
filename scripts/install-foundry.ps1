<#
.SYNOPSIS
  Installs Foundry (anvil/forge) on Windows via foundryup and ensures PATH.

.USAGE
  powershell -ExecutionPolicy Bypass -File scripts\install-foundry.ps1
#>

Param(
  [string]$Proxy,
  [switch]$ProxyUseDefaultCredentials
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Write-Section($Text) {
  Write-Host "`n=== $Text ===`n" -ForegroundColor Cyan
}

function Ensure-PathEntry($Entry) {
  $current = [Environment]::GetEnvironmentVariable('Path','User')
  if (-not $current) { $current = '' }
  if ($current -notlike "*${Entry}*") {
    [Environment]::SetEnvironmentVariable('Path', "$Entry;$current", 'User')
  }
  if ($env:Path -notlike "*${Entry}*") {
    $env:Path = "$Entry;$env:Path"
  }
}

Write-Section 'Downloading foundryup installer'
$dest = Join-Path $env:TEMP 'foundryup.ps1'
$urls = @(
  'https://raw.githubusercontent.com/foundry-rs/foundry/master/foundryup/foundryup.ps1',
  'https://raw.githubusercontent.com/foundry-rs/foundry/master/foundryup/install.ps1'
)

# Ensure TLS 1.2 on older PowerShell
try { [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12 } catch { }

# Adopt proxy from param or environment
if (-not [string]::IsNullOrWhiteSpace($Proxy)) {
  $env:HTTP_PROXY = $Proxy
  $env:HTTPS_PROXY = $Proxy
}
elseif (-not $env:HTTPS_PROXY -and $env:HTTP_PROXY) {
  $env:HTTPS_PROXY = $env:HTTP_PROXY
}

if ($ProxyUseDefaultCredentials) {
  try {
    [System.Net.WebRequest]::DefaultWebProxy = [System.Net.WebRequest]::GetSystemWebProxy()
    [System.Net.WebRequest]::DefaultWebProxy.Credentials = [System.Net.CredentialCache]::DefaultCredentials
  } catch { }
}

function Test-ValidFile($p) {
  if (-not (Test-Path $p)) { return $false }
  if ((Get-Item $p).Length -le 0) { return $false }
  try {
    $head = (Get-Content -LiteralPath $p -TotalCount 1 -ErrorAction Stop)
    # Reject typical error bodies like "404" or HTML
    if ($head -match '^(404|<!DOCTYPE|<html)') { return $false }
  } catch { return $false }
  return $true
}

$downloaded = $false

foreach ($url in $urls) {
  if ($downloaded) { break }
  Remove-Item -LiteralPath $dest -ErrorAction SilentlyContinue

  # Attempt 1: curl.exe
  try {
    $curl = (Get-Command curl.exe -ErrorAction SilentlyContinue)
    if ($curl) {
      & $curl.Path -L $url -o $dest
      if (Test-ValidFile $dest) { $downloaded = $true; break }
    }
  } catch { }

  # Attempt 2: Invoke-WebRequest
  if (-not $downloaded) {
    try {
      $invokeParams = @{ Uri = $url; OutFile = $dest }
      if ($PSVersionTable.PSVersion.Major -lt 6) { $invokeParams['UseBasicParsing'] = $true }
      if ($Proxy) { $invokeParams['Proxy'] = $Proxy }
      if ($ProxyUseDefaultCredentials) { $invokeParams['ProxyUseDefaultCredentials'] = $true }
      Invoke-WebRequest @invokeParams
      if (Test-ValidFile $dest) { $downloaded = $true; break }
    } catch { }
  }

  # Attempt 3: WebClient (proxy-aware)
  if (-not $downloaded) {
    try {
      $wc = New-Object System.Net.WebClient
      if ($Proxy) {
        $wc.Proxy = New-Object System.Net.WebProxy($Proxy)
        if ($ProxyUseDefaultCredentials) { $wc.Proxy.Credentials = [System.Net.CredentialCache]::DefaultCredentials }
      } else {
        $wc.Proxy = [System.Net.WebRequest]::GetSystemWebProxy()
        if ($ProxyUseDefaultCredentials) { $wc.Proxy.Credentials = [System.Net.CredentialCache]::DefaultCredentials }
      }
      $wc.DownloadFile($url, $dest)
      if (Test-ValidFile $dest) { $downloaded = $true; break }
    } catch { }
  }
}

if (-not $downloaded) {
  Write-Warning 'Download failed after multiple URLs/methods. Check your internet connection or proxy.'
  throw "Unable to download foundryup installer"
}

Write-Section 'Running installer (ExecutionPolicy Bypass)'
try {
  Unblock-File -LiteralPath $dest -ErrorAction SilentlyContinue
  powershell -ExecutionPolicy Bypass -File $dest
} catch {
  Write-Warning 'Installer failed. You may need to allow script execution.'
  Write-Host 'Try: Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned' -ForegroundColor Yellow
  throw
}

Write-Section 'Ensuring PATH contains %USERPROFILE%\\.foundry\\bin'
$foundryBin = Join-Path $env:USERPROFILE '.foundry\bin'
Ensure-PathEntry $foundryBin

Write-Section 'Initializing Foundry (foundryup)'
try {
  & "$foundryBin\foundryup.exe" 2>$null | Out-Null
} catch {
  try { foundryup | Out-Null } catch { Write-Warning 'foundryup not found on PATH; continuing if tools exist.' }
}

Write-Section 'Verifying installation'
try {
  $anvilVer = (anvil --version)
  $forgeVer = (forge --version)
  Write-Host "anvil: $anvilVer"
  Write-Host "forge: $forgeVer"
  Write-Host "Done. If commands fail in new terminals, sign out/in or reopen PowerShell." -ForegroundColor Green
} catch {
  Write-Warning 'anvil/forge not on PATH yet. Open a NEW PowerShell and run: anvil --version; forge --version'
}
