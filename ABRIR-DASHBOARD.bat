@echo off
title NexaTag - Master Dashboard $NEXA
cd /d "%~dp0"
where python >nul 2>nul
if %errorlevel%==0 (
  echo Reiniciando servidor + proxy en vivo v4 en http://127.0.0.1:8765 ...
  powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort 8765 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }"
  timeout /t 1 /nobreak >nul
  start "NexaTag Live Server (no cerrar)" /min python "%~dp0server.py"
  timeout /t 2 /nobreak >nul
  start http://127.0.0.1:8765/index.html
) else (
  echo Python no encontrado: abriendo index.html directo...
  start "" "%~dp0index.html"
)
exit
