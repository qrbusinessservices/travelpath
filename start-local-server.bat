@echo off
setlocal
cd /d "%~dp0"
title Dymon Coventry Smart Navigator - Premsingh Padya

echo.
echo Dymon Coventry Smart Navigator
echo Designed and developed by Premsingh Padya
echo.

REM Use the Python launcher when available because it is quick and reliable.
where py >nul 2>nul
if %errorlevel%==0 (
  start "" "http://localhost:8080/"
  py -m http.server 8080
  goto :end
)

where python >nul 2>nul
if %errorlevel%==0 (
  start "" "http://localhost:8080/"
  python -m http.server 8080
  goto :end
)

REM Use the dependency-free Node server when Node.js is already installed.
where node >nul 2>nul
if %errorlevel%==0 (
  node scripts\static-server.mjs
  goto :end
)

REM Final fallback: Windows PowerShell is built into supported Windows systems.
echo Python and Node.js were not detected.
echo Starting the built-in PowerShell local server instead...
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-local-server.ps1" -Port 8080

:end
if errorlevel 1 (
  echo.
  echo The local server stopped with an error.
  pause
)
endlocal
