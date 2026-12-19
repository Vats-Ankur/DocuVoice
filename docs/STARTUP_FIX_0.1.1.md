# DocuVoice 0.1.1 startup recovery

A user reported that version 0.1.0 opens a blank window on Windows. The precise failure has not been reproduced on Windows in the build environment. This release adds compatibility and diagnostics; it is not a claim that the user's underlying failure is confirmed resolved.

## Trying this build

1. Close every running DocuVoice window.
2. Extract DocuVoice-Windows-x64-0.1.1.zip into a new folder.
3. Run DocuVoice.exe. You should see a versioned startup screen followed by the reading room.
4. If the window is still blank, close it and run Launch-without-GPU.cmd from the same folder. This sets a process-local WebView2 rendering argument; it does not modify the registry, saved documents, credentials, or system settings.
5. If a startup diagnostic appears, copy its text or take a screenshot and share it when reporting the problem. It includes the runtime user agent and frontend exception, not document content or API credentials.
6. If both launch methods remain blank, install or repair the Microsoft Edge WebView2 Evergreen Runtime, then restart DocuVoice: https://developer.microsoft.com/en-us/microsoft-edge/webview2/

Do not delete your application data as part of these steps. Native document storage and the application identifier are unchanged.

## Changes

- Visible plain HTML startup screen remains available independently of React.
- Classic startup monitor catches load errors, JavaScript initialization failures and a 15-second startup timeout.
- Dynamically loaded application root catches initialization failures and displays a diagnostic.
- React error boundary prevents a render exception from leaving an empty UI.
- Relative frontend asset paths and ES2020 application compilation.
- Separate launcher to test GPU-disabled WebView2 rendering.
- Production-asset tests with release CSP at a Windows-style application origin, simulated desktop IPC, deliberately missing module and JavaScript-disabled scenarios.

## Validation

13 unit tests pass. Three production startup scenarios pass in Chromium with simulated IPC. The Windows x64 release executable is cross-compiled. Native WebView2, GPU behavior and audible speech still require confirmation on Windows.

The included technical guide describes version 0.1.0; this note records the 0.1.1 changes. Dependency versions and main features are unchanged.
