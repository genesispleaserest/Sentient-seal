<#
.SYNOPSIS
  Capture a full-screen screenshot to a PNG file (Windows PowerShell).

.EXAMPLE
  ./scripts/capture-screenshot.ps1 -Path ./demo/shot-1.png
#>
Param(
  [Parameter(Mandatory = $true)]
  [string]$Path
)

$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

$bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
$bmp = New-Object System.Drawing.Bitmap $bounds.Width, $bounds.Height
$g = [System.Drawing.Graphics]::FromImage($bmp)

try {
  $g.CopyFromScreen($bounds.Location, [System.Drawing.Point]::Empty, $bounds.Size)
  $dir = Split-Path -Parent (Resolve-Path -LiteralPath (Split-Path -Leaf -Path $Path) -ErrorAction SilentlyContinue)
  if (-not $dir) { $dir = Split-Path -Parent $Path }
  if ($dir -and -not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir | Out-Null }
  $bmp.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
  Write-Host "Saved screenshot -> $Path"
}
finally {
  $g.Dispose()
  $bmp.Dispose()
}

