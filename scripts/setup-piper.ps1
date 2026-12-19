# DocuVoice prerequisite bootstrap. Windows PowerShell 5.1 or newer.
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$voices = Join-Path $env:APPDATA 'app.docuvoice.desktop\voices'
$runtime = Join-Path $voices 'runtime'
$python = Join-Path $runtime 'Scripts\python.exe'
$basePython = Join-Path $env:LOCALAPPDATA 'Programs\Python\Python313\python.exe'
$cache = Join-Path $env:TEMP ('docuvoice-setup-' + [guid]::NewGuid().ToString('N'))
$log = Join-Path $voices 'setup-piper.log'
$transcribing = $false
$exitCode = 1
function Test-Python([string]$Executable) {
    if (-not (Test-Path -LiteralPath $Executable -PathType Leaf)) { return $false }
    try {
        & $Executable -I -c "import sys,struct,platform; sys.exit(0 if sys.version_info[:2] in [(3,11),(3,12),(3,13)] and struct.calcsize('P')==8 and platform.machine().upper() in ['AMD64','X86_64'] else 1)" 2>$null
        return ($LASTEXITCODE -eq 0)
    } catch { return $false }
}
function Get-VerifiedInstaller([string]$Url, [string]$File, [string]$Publisher, [string]$Sha256 = '') {
    Write-Host "Downloading prerequisite from $Url"
    Invoke-WebRequest -UseBasicParsing -Uri $Url -OutFile $File -TimeoutSec 300
    if ($Sha256 -and (Get-FileHash -LiteralPath $File -Algorithm SHA256).Hash -ne $Sha256) {
        throw 'Installer checksum verification failed. Nothing was installed.'
    }
    $signature = Get-AuthenticodeSignature -LiteralPath $File
    if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch $Publisher) {
        throw 'Installer signature or publisher verification failed. Nothing was installed.'
    }
}
try {
    if (-not [Environment]::Is64BitOperatingSystem) { throw 'DocuVoice requires 64-bit Windows.' }
    foreach ($file in @('download-piper.py','piper-voices.json')) {
        if (-not (Test-Path -LiteralPath (Join-Path $PSScriptRoot $file))) { throw "Missing $file. Extract the complete setup package into the scripts folder." }
    }
    New-Item -ItemType Directory -Path $voices,$cache -Force | Out-Null
    Start-Transcript -Path $log -Append | Out-Null
    $transcribing = $true
    [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
    Write-Host 'Preparing Piper and English voices for DocuVoice.'
    if (-not (Test-Python $python)) {
        $candidate = $null
        $launcher = Get-Command py.exe -ErrorAction SilentlyContinue
        if ($launcher) {
            foreach ($version in @('-3.13','-3.12','-3.11')) {
                try {
                    $found = & $launcher.Source $version -I -c 'import sys; print(sys.executable)' 2>$null
                    if ($LASTEXITCODE -eq 0 -and $found -and (Test-Python ([string]$found))) { $candidate = [string]$found; break }
                } catch { } # Missing launcher versions are expected on a new PC.
            }
        }
        if (-not $candidate) {
            foreach ($path in @($basePython,(Join-Path $env:LOCALAPPDATA 'Programs\Python\Python312\python.exe'),(Join-Path $env:LOCALAPPDATA 'Programs\Python\Python311\python.exe'))) {
                if (Test-Python $path) { $candidate = $path; break }
            }
        }
        if (-not $candidate) {
            $installer = Join-Path $cache 'python-3.13.15-amd64.exe'
            Get-VerifiedInstaller 'https://www.python.org/ftp/python/3.13.15/python-3.13.15-amd64.exe' $installer 'O=Python Software Foundation(?:,|$)' 'edec09c4853aeae9ac36efb8c9f95b6b8e2fee65eee56d9767a8b7c69c574403'
            Write-Host 'Installing Python 3.13.15 for your Windows account...'
            $target = Split-Path -Parent $basePython
            $process = Start-Process -FilePath $installer -ArgumentList @('/quiet','InstallAllUsers=0','Include_launcher=0','Include_test=0','Include_pip=1','PrependPath=0',('TargetDir="' + $target + '"')) -Wait -PassThru
            if ($process.ExitCode -notin @(0,3010)) { throw "Python installer failed with exit code $($process.ExitCode)." }
            if (-not (Test-Python $basePython)) { throw 'Python did not become available. Restart Windows if requested and rerun setup.' }
            $candidate = $basePython
        }
        # Preserve a broken/unsupported environment for recovery; never remove voice models.
        if (Test-Path -LiteralPath $runtime) {
            Move-Item -LiteralPath $runtime -Destination ($runtime + '-backup-' + [guid]::NewGuid().ToString('N'))
        }
        Write-Host 'Creating the private Piper environment...'
        & $candidate -I -m venv $runtime
        if ($LASTEXITCODE -ne 0) { throw 'Could not create the Piper environment.' }
    }
    Write-Host 'Installing Piper and its Python dependencies...'
    & $python -I -m pip install --disable-pip-version-check --only-binary=:all: --upgrade 'piper-tts==1.4.2'
    if ($LASTEXITCODE -ne 0) { throw 'Piper package installation failed. Check the package download errors above and your internet connection.' }
    # Import native modules to detect missing Microsoft runtime dependencies.
    $importsOk = $false
    try { & $python -I -c 'from piper import PiperVoice; import onnxruntime'; $importsOk = ($LASTEXITCODE -eq 0) } catch { }
    if (-not $importsOk) {
        $vc = Join-Path $cache 'vc_redist.x64.exe'
        Get-VerifiedInstaller 'https://aka.ms/vc14/vc_redist.x64.exe' $vc 'O=Microsoft Corporation(?:,|$)'
        Write-Host 'Installing Microsoft Visual C++ runtime. Windows may request administrator approval.'
        $process = Start-Process -FilePath $vc -ArgumentList @('/install','/quiet','/norestart') -Verb RunAs -Wait -PassThru
        if ($process.ExitCode -notin @(0,3010,1638)) { throw "Microsoft runtime installer failed with exit code $($process.ExitCode)." }
        & $python -I -c 'from piper import PiperVoice; import onnxruntime'
        if ($LASTEXITCODE -ne 0) { throw 'Piper still cannot load. Restart Windows if requested, then rerun setup. See the log for details.' }
    }
    Write-Host 'Downloading English voices only (38 models, about 2.6 GiB). Verified existing files are skipped.'
    $downloadCode = @'
import json,pathlib,runpy,sys
loader=runpy.run_path(sys.argv[1])
catalog=json.loads(pathlib.Path(sys.argv[2]).read_text(encoding='utf-8'))
keys=[k for k,v in catalog.items() if v['language']['family']=='en']
for i,key in enumerate(keys):
    print(str(i+1)+'/'+str(len(keys))+': '+key,flush=True)
    loader['download_voice'](pathlib.Path(sys.argv[3]),key,catalog)
'@
    & $python -I -c $downloadCode (Join-Path $PSScriptRoot 'download-piper.py') (Join-Path $PSScriptRoot 'piper-voices.json') $voices
    if ($LASTEXITCODE -ne 0) { throw 'English voice download failed. Rerun setup to retry; verified completed files are kept.' }
    Write-Host "Setup complete. Voices: $voices"
    Write-Host 'In DocuVoice: Voice settings > Piper > Refresh voices, then choose a voice and Sample.'
    $exitCode = 0
} catch {
    Write-Host ("SETUP FAILED: " + $_.Exception.Message) -ForegroundColor Red
    Write-Host "Setup log: $log"
} finally {
    if ($transcribing) { Stop-Transcript | Out-Null }
    if (Test-Path -LiteralPath $cache) { Remove-Item -LiteralPath $cache -Recurse -Force -ErrorAction SilentlyContinue }
}
exit $exitCode
