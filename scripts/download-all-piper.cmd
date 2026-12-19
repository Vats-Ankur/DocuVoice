@echo off
setlocal
set "DOCUVOICE_VOICES=%APPDATA%\app.docuvoice.desktop\voices"
if not exist "%DOCUVOICE_VOICES%\runtime\Scripts\python.exe" (
 echo Run setup-piper.cmd first.
 pause
 exit /b 1
)
echo Downloading all 177 catalogue voices, about 10.9 GiB. Existing verified files are skipped.
"%DOCUVOICE_VOICES%\runtime\Scripts\python.exe" -I "%~dp0download-piper.py" "%DOCUVOICE_VOICES%" --all "%~dp0piper-voices.json"
if errorlevel 1 echo Download interrupted. Run this script again to retry and keep completed voices.
pause
