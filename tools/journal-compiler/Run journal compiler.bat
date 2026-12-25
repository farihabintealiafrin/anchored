@echo off
rem Double-click to run the journal compiler. Everything stays on this computer.
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 (
  echo Python isn't installed yet. See step 1 in README.md.
  pause
  exit /b 1
)
py compile_journal.py
echo.
pause
