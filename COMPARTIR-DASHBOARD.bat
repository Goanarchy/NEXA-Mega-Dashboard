@echo off
title NexaTag - Compartir gratis sin tarjeta
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0COMPARTIR.ps1"
echo.
pause
