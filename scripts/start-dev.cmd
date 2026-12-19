@echo off
setlocal
cd /d "%~dp0.."
if not exist node_modules (call npm ci)
if errorlevel 1 goto :failed
call npm run desktop
if errorlevel 1 goto :failed
exit /b 0
:failed
echo See docs\INSTALL_WINDOWS.md for required tools.
pause
exit /b 1
