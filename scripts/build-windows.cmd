@echo off
setlocal
cd /d "%~dp0.."
where node >nul 2>&1 || (echo Install Node.js 22 LTS or newer first. & pause & exit /b 1)
where cargo >nul 2>&1 || (echo Install Rust using rustup and reopen this window. & pause & exit /b 1)
echo Installing the locked JavaScript dependencies...
call npm ci
if errorlevel 1 goto :failed
call npm test
if errorlevel 1 goto :failed
call npm run package:windows
if errorlevel 1 goto :failed
echo.
echo Installer: src-tauri\target\release\bundle\nsis\
echo Portable executable: src-tauri\target\release\docuvoice.exe
pause
exit /b 0
:failed
echo.
echo Build failed. Read the error above and docs\INSTALL_WINDOWS.md.
pause
exit /b 1
