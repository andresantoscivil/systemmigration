@echo off
cd /d "%~dp0"
REM Remove o bloqueio "veio da internet" (Mark of the Web) que o Windows aplica ao zip.
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "Get-ChildItem -LiteralPath '%~dp0' -File | ForEach-Object { Unblock-File -LiteralPath $_.FullName -ErrorAction SilentlyContinue }"
powershell.exe -NoProfile -ExecutionPolicy Bypass -STA -File "%~dp0HiveMonitor.ps1"
if errorlevel 1 pause