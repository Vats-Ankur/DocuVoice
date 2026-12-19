# DocuVoice 0.3.2 — voice downloads and reading controls

## Install

Extract the entire Windows ZIP. Keep DocuVoice.exe and WebView2Loader.dll together, then run DocuVoice.exe. Microsoft Edge WebView2 Runtime is required. Your existing library and settings use the same app-data folder.

## All Piper voices

Voice settings (top right) → Piper → Download Piper voices shows all 177 voice models in the bundled catalogue snapshot from https://huggingface.co/rhasspy/piper-voices/raw/main/voices.json, retrieved September 25, 2026 UTC. The full set is about 10.9 GiB. Voice weights are downloaded onto your PC, not included in the application ZIP.

1. Run `scripts\setup-piper.cmd`. Setup reuses compatible x64 Python 3.11–3.13 or downloads and installs Python 3.13.15 for your account, creates the private Piper environment, installs Piper and its dependencies, checks native imports, and installs the Microsoft Visual C++ runtime if needed. It then downloads only the 38 English voice models (about 2.6 GiB). Keep `setup-piper.ps1`, `download-piper.py` and `piper-voices.json` beside the CMD file. Internet is required. A Microsoft runtime installation may prompt for administrator approval. Installer signatures are verified before execution; the Python installer also has a pinned SHA-256 hash. Failed setup details are saved in `%APPDATA%\app.docuvoice.desktop\voices\setup-piper.log`.
2. Open Voice settings, choose Piper and expand **Download Piper voices**.
3. Search by language, country or voice name and select **Download selected**, or select **Download all (177)**.
4. Completed voices appear under Downloaded voice and in the playback-bar dropdown. Choose a voice and press **Sample**.

Keep the app open during downloading. **Stop after current voice** finishes the current model then stops the queue. If a download fails, retry: completed files with matching checksums are skipped. Allow at least 12 GiB of free space for all voices, plus the Python runtime. Each model includes its `.onnx.json` configuration and a separate `.MODEL_CARD` containing the author's licensing information. Review that license before use. Some models use restrictive licenses. Multi-speaker models currently use their default speaker.

Alternatively, run `scripts\download-all-piper.cmd` after setup; it downloads the same catalogue to the same folder. Download scripts, catalogue and voice files must retain their filenames. New upstream voices require a future catalogue update or manual installation.

The default folder is `%APPDATA%\app.docuvoice.desktop\voices`. **Open voices folder** shows the actual location. Downloads use HTTPS and validate the catalogue's sizes and MD5 digests to detect transfer errors. Temporary downloads are not offered as installed models. MD5 verification is not a publisher signature. Narration after setup runs offline.

Official voice samples: https://rhasspy.github.io/piper-samples/
Official voice documentation: https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/VOICES.md

## Reading controls

- Larger Play/Pause, Previous, Next and Stop controls are centered in the reading area.
- The duplicate Offline voice button is removed. Use the top-right Voice settings button; the playback bar retains quick voice selection and Sample.
- Drag the right edge of the left sidebar to resize it. The width is saved. Double-click the divider to reset. Keyboard users can focus the divider and press Left/Right.
- Hold Ctrl and use the mouse wheel over the document to zoom; touchpad pinch gestures use the same handler on supported Windows/WebView2 devices. Regular wheel or two-finger scrolling still scrolls.
- PDF zoom ranges from 50–300%. TXT/DOCX reading view adjusts text size from 12–48 px. Existing toolbar controls remain available.

## Validation and limitations

Production frontend build and Windows x64 cross-build; 22 JavaScript unit tests; 4 downloader tests; browser checks for resize persistence, document zoom, centered controls, all 177 catalogue entries and download queues, and prior PDF navigation/voice previews. One real Piper voice was downloaded and checksum-verified; all 177 weights were not downloaded in the build environment. Browser tests simulate native IPC and speech. Native Windows startup, hardware touchpad gestures and audible Piper playback still require Windows verification. This development build is unsigned.

Setup bootstrap update: Windows Python 3.13 wheel dependencies were resolved and downloaded for compatibility checking. Windows installer execution and live Windows setup were not exercised in this build environment. Existing voice models are retained when rerunning setup.

Encoding fix: the downloader explicitly reads voice configurations and the catalogue as UTF-8, including catalogue bytes received from the desktop app. This avoids Windows CP1252 decoding errors for phonetic symbols. Replace scripts/download-piper.py and rerun setup; verified existing voice files are reused.
