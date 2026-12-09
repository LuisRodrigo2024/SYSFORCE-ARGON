@echo off
setlocal
cd /d "%~dp0"
title ARGON - Revision local
echo ARGON se abrira en tu navegador. Deja abierta esta ventana mientras lo usas.
echo Para terminar, presiona Ctrl+C.
call npm.cmd run dev -- --port 5190 --open /
if errorlevel 1 pause
