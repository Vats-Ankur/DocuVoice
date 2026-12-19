# Validation — 0.2.0

- Production frontend build and TypeScript checks passed.
- 15 Vitest tests passed (including cover/spread page grouping).
- Six existing browser workflows passed: TXT, persistence, theme/voice dialog, DOCX, PDF highlighting/zoom and search.
- Eight new PDF workflows passed: nested outline destinations, read-from-page, direct entry and Play, layouts and scroll tracking, thumbnails, comments, exact attachment bytes, bookmark filtering.
- Production-origin/CSP startup, static fallback and missing-module diagnostic tested in Chromium with a simulated desktop bridge. Piper settings tested with a simulated voice-pack response.
- Windows x64 executable cross-compiled from the release source. Not executed on Windows here.
- Piper 1.4.2 Windows wheel availability verified for Python 3.11. No model weights or runtime are redistributed.

Browser narration is simulated. These checks do not establish audible output, native Windows voice enumeration, native folder opening, Piper runtime installation, WebView2 download handling or resolution of the earlier blank-window report. Use the Windows acceptance checklist in READER_AND_VOICES.md. Historical validation files from 0.1.x are not evidence for 0.2.0.
