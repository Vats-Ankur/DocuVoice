@echo off
setlocal
if not exist "%~dp0setup-piper.ps1" (
 echo Missing setup-piper.ps1. Extract the complete setup package into this scripts folder.
 pause
 exit /b 1
)
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0setup-piper.ps1"
set "DOCUVOICE_SETUP_RESULT=%ERRORLEVEL%"
pause
exit /b %DOCUVOICE_SETUP_RESULT%
