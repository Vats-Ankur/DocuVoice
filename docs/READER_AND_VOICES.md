# DocuVoice 0.2.0 — reader and downloadable voices

## Reader panels

Import a PDF to show PDF bookmarks, Page thumbnails, Document comments, and Attachments in the left sidebar. The original Bookmarks panel contains your saved narration bookmarks. PDF bookmarks contains the document's embedded table of contents, supports nested sections and search, and navigates to internal destinations. External bookmark links are not opened.

Thumbnails render as they approach the visible sidebar. Comments are read-only PDF annotation text, with a button to navigate to their page; this release does not create or edit annotations. Attachments includes document-level embedded files and file-attachment annotations. Select a file to save it; files never execute automatically. Empty PDFs show an explicit empty-panel message.

## Page layouts and narration

Use the Page layout selector for Single page, Continuous, Facing, or Continuous Facing. Facing layouts show the cover alone followed by pairs 2–3, 4–5, etc. Pages outside the nearby viewport keep placeholders, limiting the number of full-resolution canvases.

Enter a page number and press Enter (or leave the field), select a thumbnail/bookmark/comment, or scroll in a continuous layout. Then select **Read from this page**. It starts at the first extracted sentence on that page and continues through the rest of the document. After navigation, the main Play button also starts from the newly selected page rather than resuming the old sentence. If a page has no text, narration skips to the next page with extractable text. OCR is not included. Scroll while listening to stop narration and choose a new starting page.

## Optional Piper voices: one-time Windows setup

Windows and OpenAI voice options remain available. Downloadable voices use Piper, not arbitrary voice recordings or OpenAI voice files. The optional engine and models are not bundled.

1. Extract all the included scripts together. Python is detected or installed automatically by setup.
2. Run `scripts\setup-piper.cmd`. It installs a compatible Python runtime when absent, creates a private environment, installs `piper-tts==1.4.2` and dependencies, and downloads English voices. Internet is required. See UPGRADE_0.3.2.md for automatic prerequisite setup.
3. In the app, open Voice settings, select **Piper · Downloaded offline voices**, and select **Open voices folder**.
4. Copy a trusted Piper model and its matching configuration into that folder, for example `en_US-lessac-medium.onnx` and `en_US-lessac-medium.onnx.json`. Do not rename one without renaming the other. Keep each model's license/model card.
5. Select **Refresh voices**, choose the voice, and select **Preview this voice**.

Default folder:

```text
%APPDATA%\app.docuvoice.desktop\voices\
  en_US-lessac-medium.onnx
  en_US-lessac-medium.onnx.json
  runtime\Scripts\python.exe
```

The actual folder is displayed by the app. It is writable per user, independent of the executable folder, and persists across app updates unless app data is removed. Reuse this folder to add more model/config pairs; no reinstall is needed. Install the engine once before expecting model files to work.

An optional command to download an example voice, after setup, in Command Prompt:

```bat
cd /d "%APPDATA%\app.docuvoice.desktop\voices"
"runtime\Scripts\python.exe" -m piper.download_voices en_US-lessac-medium
```

Use the official [Piper repository](https://github.com/OHF-Voice/piper1-gpl) and its [Python API documentation](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/API_PYTHON.md). Piper is GPL-licensed; individual voice models have their own licenses. This package does not redistribute Piper or voice weights.

After installation, synthesis runs offline. The app invokes its fixed Python runner without a shell, validates voice paths and configuration size, enforces a 90-second / 20 MB per-segment limit, and removes temporary WAV files after loading. During generation, a temporary WAV exists in the voices folder; an abrupt app/process termination can leave `.audio-*.wav` files, which can be deleted while the app is closed. Playback audio uses the existing bounded session cache. This initial adapter reloads the model per sentence, so gaps and startup latency depend on hardware. Multi-speaker models currently use their default speaker. Arbitrary ONNX formats are not supported.

## Developer implementation

- `src/components/PdfWorkspace.tsx`: four layout modes, nearby-page rendering and scroll page tracking.
- `src/components/PdfNavigation.tsx`: PDF.js outline destinations, thumbnails, annotation comments, lazy attachment export.
- `src/App.tsx`: explicit page navigation and narration synchronization.
- `src/components/VoiceSettings.tsx`: voice-folder discovery, refresh, runtime status and model selection.
- `src-tauri/src/lib.rs`: folder commands, model validation and bounded Piper subprocess synthesis.
- `tests/reader-features.mjs`: browser integration checks using `samples/Reader_features.pdf`.

The stack remains React, TypeScript, Vite, PDF.js, Tauri, Rust and SQLite, with optional Piper/Python. Open the source workspace and follow `docs/INSTALL_WINDOWS.md` for the main development setup. Run `npm ci`, `npm run build`, `npm test`; then `npm run desktop` on Windows or `npm run package:windows` for an installer.

## Windows acceptance checks

Extract the complete portable package before running DocuVoice.exe. WebView2 is required. This unsigned development build must be tested on Windows: startup, installed voices, Piper setup and audible playback, pause/resume, rapid page jumps, attachment save behavior and longer PDFs. Browser simulations and cross-compilation cannot verify Windows behavior. The previous blank-window issue remains unconfirmed until tested on the user's machine; the startup diagnostics and GPU-disabled launcher are retained.
