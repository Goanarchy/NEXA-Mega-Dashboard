param([switch]$NoPause, [switch]$NoOpen)
$ErrorActionPreference = 'Continue'
$root = $PSScriptRoot
if (-not $root) { $root = Split-Path -Parent $MyInvocation.MyCommand.Path }
Set-Location $root
$pages = 'https://goanarchy.github.io/NEXA-Mega-Dashboard/'

Write-Host ''
Write-Host '============================================================'
Write-Host '  NEXATAG - ENLACE GRATIS PARA TI Y TU PRIMO (sin tarjeta)'
Write-Host '============================================================'
Write-Host ''

Write-Host '[1/4] Reiniciando tu servidor local (puerto 8765)...'
Get-NetTCPConnection -LocalPort 8765 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }
Get-Process cloudflared -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2
Start-Process python -ArgumentList 'server.py' -WorkingDirectory $root -WindowStyle Minimized

$localOk = $false
for ($i = 0; $i -lt 20; $i++) {
  try {
    $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 3 'http://127.0.0.1:8765/api/health'
    if ($r.StatusCode -eq 200) { $localOk = $true; break }
  } catch { }
  Start-Sleep -Seconds 1
}
if (-not $localOk) {
  Write-Host 'ERROR: el servidor local no arranco. Prueba abrir ABRIR-DASHBOARD.bat.' -ForegroundColor Red
  if (-not $NoPause) { Read-Host 'Pulsa Enter para cerrar' }
  return
}
Write-Host '      Servidor local listo.'

Write-Host '[2/4] Buscando Cloudflare Tunnel (gratis, sin tarjeta)...'
$cf = $null
foreach ($cand in @('C:\Program Files (x86)\cloudflared\cloudflared.exe', 'C:\Program Files\cloudflared\cloudflared.exe')) {
  if (Test-Path $cand) { $cf = $cand; break }
}
if (-not $cf) {
  $cmd = Get-Command cloudflared -ErrorAction SilentlyContinue
  if ($cmd) { $cf = $cmd.Source }
}
if (-not $cf) {
  Write-Host 'No se encontro cloudflared en este PC.' -ForegroundColor Yellow
  Write-Host 'Descargalo gratis (sin tarjeta) desde:'
  Write-Host '  https://developers.cloudflare.com/cloudflared/get-started/'
  Write-Host 'Mientras tanto, el enlace publico fijo sigue siendo:'
  Write-Host "  $pages"
  if (-not $NoPause) { Read-Host 'Pulsa Enter para cerrar' }
  return
}

Write-Host '[3/4] Levantando el tunel seguro hacia tu PC...'
$logOut = Join-Path $env:TEMP 'nexatag-tunnel.log'
$logErr = Join-Path $env:TEMP 'nexatag-tunnel.err.log'
Remove-Item $logOut, $logErr -Force -ErrorAction SilentlyContinue
Start-Process $cf -ArgumentList @('tunnel', '--url', 'http://127.0.0.1:8765', '--no-autoupdate') -WorkingDirectory $root -RedirectStandardOutput $logOut -RedirectStandardError $logErr -WindowStyle Minimized

$url = $null; $hostName = $null
for ($i = 0; $i -lt 45; $i++) {
  Start-Sleep -Seconds 1
  $all = ''
  if (Test-Path $logOut) { $all += (Get-Content $logOut -Raw -ErrorAction SilentlyContinue) }
  if (Test-Path $logErr) { $all += (Get-Content $logErr -Raw -ErrorAction SilentlyContinue) }
  $m = [regex]::Match([string]$all, 'https://[a-z0-9-]+\.trycloudflare\.com')
  if ($m.Success) { $url = $m.Value; $hostName = ([uri]$url).Host; break }
}
if (-not $url) {
  Write-Host 'El tunel tardo demasiado en aparecer. Revisa tu conexion e intentalo otra vez.' -ForegroundColor Red
  if (-not $NoPause) { Read-Host 'Pulsa Enter para cerrar' }
  return
}

$dataDir = Join-Path $root 'data_nexatag'
New-Item -ItemType Directory -Force -Path $dataDir | Out-Null
$enc = New-Object System.Text.UTF8Encoding($false)
[IO.File]::WriteAllText((Join-Path $dataDir 'remote_allowlist.txt'), ($hostName + "`n"), $enc)

Write-Host '[4/4] Comprobando que el enlace abre...'
$tunOk = $false
for ($i = 0; $i -lt 30; $i++) {
  try {
    $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 10 ($url + '/api/health')
    if ($r.StatusCode -eq 200) { $tunOk = $true; break }
  } catch { }
  Start-Sleep -Seconds 3
}

$linkFile = Join-Path $dataDir 'enlace-actual.txt'
$lines = @(
  'ENLACE COMPLETO (con tu servidor, para ti y tu primo):',
  $url,
  '',
  'ENLACE PUBLICO FIJO (GitHub Pages, modo basico):',
  $pages,
  '',
  ('Generado: ' + (Get-Date -Format 'yyyy-MM-dd HH:mm')),
  'Nota: el enlace del tunel cambia cada vez que ejecutas COMPARTIR-DASHBOARD.bat.',
  'Comparte el enlace del tunel SOLO con personas de confianza.'
)
[IO.File]::WriteAllLines($linkFile, $lines, $enc)

Write-Host ''
Write-Host '============================================================'
if ($tunOk) { Write-Host '  LISTO. Enlace completo (copia y enviaselo a tu primo):' -ForegroundColor Green }
else { Write-Host '  Enlace creado (el DNS de tu router puede tardar 1-2 min; reintenta abrirlo):' -ForegroundColor Yellow }
Write-Host "  $url" -ForegroundColor Cyan
Write-Host '  Enlace fijo publico (GitHub Pages):'
Write-Host "  $pages"
Write-Host '============================================================'
Write-Host 'El enlace del tunel cambia cada vez que ejecutas este lanzador.'
Write-Host 'Mientras esta ventana/proceso este activo, tu primo entra desde su movil/PC.'
Write-Host 'Para apagar el acceso remoto: cierra cloudflared o reinicia con ABRIR-DASHBOARD.bat.'
Write-Host ''

if (-not $NoOpen) { Start-Process $url }
if (-not $NoPause) { Read-Host 'Pulsa Enter para cerrar esta ventana (el dashboard sigue abierto en segundo plano)' }
