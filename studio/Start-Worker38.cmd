@echo off
setlocal
cd /d "%~dp0"
if not exist "%~dp0runtime\electron.exe" exit /b 2
start "" "%~dp0runtime\electron.exe" "." --worker38
