@echo off
rem Start the local dev server with hot reload and open it in the browser.
rem Double-click this file, or run "run-dev" from a terminal in this folder. Ctrl+C stops the server.

setlocal
cd /d "%~dp0"

where npm >nul 2>nul
if errorlevel 1 (
  echo npm was not found. Install Node.js from https://nodejs.org and try again.
  goto :fail
)

rem First run on this machine: install dependencies from the lockfile.
if not exist "node_modules\" (
  echo Installing dependencies...
  call npm ci
  if errorlevel 1 goto :fail
)

call npm run dev -- --open
if errorlevel 1 goto :fail
exit /b 0

:fail
echo.
pause
exit /b 1
