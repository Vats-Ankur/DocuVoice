# Installing and building DocuVoice on Windows

## Running the compiled application

The Windows build targets x64 Windows 10/11. Windows 11 is the preferred test platform. Extract the portable package completely, then run `DocuVoice.exe`. Do not run directly from the ZIP viewer. Alternatively run the supplied setup executable if included in your delivery.

The app requires Microsoft Edge WebView2 Runtime and at least one compatible Windows text-to-speech voice. It does not require Node.js, Rust, Python, Word, or an OpenAI account for offline narration. The test executable is unsigned. An unsigned-file warning does not establish that an app is safe; verify the supplied SHA-256 checksum and follow your organization's application policy.

Official WebView2 download: https://developer.microsoft.com/en-us/microsoft-edge/webview2/

The default installer can download WebView2 when needed. For fully disconnected installation, install Microsoft's Evergreen Standalone Installer and the required Windows language voice pack before disconnecting. The portable app does not install prerequisites automatically.

## Developer prerequisites

1. Install Visual Studio Code, or use an IDE of your choice: https://code.visualstudio.com/
2. Install Node.js 22 LTS or newer from https://nodejs.org/en/download . Include npm and PATH integration. Node is the JavaScript build tool, not the desktop runtime.
3. Install Visual Studio Build Tools from https://visualstudio.microsoft.com/downloads/ . Select **Desktop development with C++**, the MSVC x64/x86 build tools, and a Windows 10 or 11 SDK. A C++ IDE is optional; the compiler and SDK are necessary.
4. Install Rust with the official Windows rustup installer from https://rustup.rs/ . Use the stable MSVC toolchain. Do not use the GNU toolchain for this project.
5. Install Microsoft Edge WebView2 Runtime if it is missing. Recent Windows installations commonly have it already.
6. Close and reopen the terminal and IDE so PATH changes take effect.

Optional package-manager commands, when Windows Package Manager is available:

```powershell
winget install --id OpenJS.NodeJS.LTS --exact
winget install --id Microsoft.VisualStudioCode --exact
winget install --id Rustlang.Rustup --exact
winget install --id Microsoft.VisualStudio.2022.BuildTools --exact
```

The final command installs the Build Tools installer; use its interface to select the C++ workload and SDK. Do not assume the workload was selected automatically.

## Check the installation

Open a new PowerShell terminal:

```powershell
node --version
npm.cmd --version
rustc --version
cargo --version
rustup show
```

Expected: Node 22 or newer, npm installed, and an active stable `x86_64-pc-windows-msvc` Rust toolchain. The checked-in lockfiles define the application dependencies. Use a current stable Rust toolchain for those lockfiles.

## Run from source

```powershell
cd C:\Projects\DocuVoice
npm.cmd ci
npm.cmd test
npm.cmd run desktop
```

The first native build can take several minutes and needs internet to download npm and Cargo dependencies. A Vite server starts on port 1420 and a native window opens. Keep the terminal open during development. Later offline app use does not require that development server.

If PowerShell blocks `npm.ps1`, use `npm.cmd` as shown; no execution-policy change is necessary.

## Build an installer

```powershell
npm.cmd run build
cargo test --manifest-path src-tauri/Cargo.toml
npm.cmd run package:windows
```

Expected output paths from a normal Windows build:

- `src-tauri\target\release\docuvoice.exe`
- `src-tauri\target\release\bundle\nsis\DocuVoice_0.1.0_x64-setup.exe`

Tauri bundles the frontend into the executable. Keep any runtime DLLs produced alongside the executable with the portable app. The native CI workflow under `.github/workflows/windows-build.yml` builds and retains artifacts when run in a repository; it does not publish releases.

## Voice setup

Windows Settings > Time & language > Language & region: install the speech component for the language you want. Restart DocuVoice after adding voices. The native Windows API enumerates compatible Microsoft-signed installed voices; it may not expose every voice in Narrator or Edge Read Aloud.

For OpenAI: obtain an API key with speech-model access and active API billing, then use the app's Voice settings. Choose OpenAI, save the key, and enable session consent. Try a short sample before a long document. Do not put the key in source files, environment examples, screenshots, or Git.

## Troubleshooting

| Symptom | Action |
| --- | --- |
| `cargo` is not recognized | Reopen the terminal after rustup installation; verify the user Cargo bin directory is on PATH. |
| `link.exe` or Windows headers missing | Add the C++ desktop workload and Windows SDK through Visual Studio Installer. |
| Blank window or WebView2 error | Install/update the WebView2 Evergreen runtime and restart. |
| Port 1420 in use | Stop the earlier DocuVoice development session; avoid running multiple Vite sessions. |
| No voice / synthesis error | Install a compatible Windows speech language pack and select System default. |
| OpenAI HTTP 401 | Replace the saved API key. |
| OpenAI HTTP 429 | Check API billing and limits; wait or switch to offline speech. |
| PDF has no narration | It may be scanned, encrypted, or lack a usable text layer. OCR is outside this version. |
| DOCX looks different | The reading view intentionally reflows text and omits images. Use PDF for fixed page layout. |

## Reset and uninstall

Use Remove in the library to delete an imported copy and its metadata. This never deletes the original file. Remove the API key through Voice settings before uninstalling if you do not want to retain the credential. Closing the app clears the audio cache.

Application data is under the directory returned by Tauri `app_data_dir`, normally `%APPDATA%\app.docuvoice.desktop` on Windows. Back it up only while the app is closed. It contains imported documents and the SQLite database. To reset everything, close DocuVoice and remove that app-specific folder; this deletes its library, preferences, and bookmarks. Credential Manager is separate.
