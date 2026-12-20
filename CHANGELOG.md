# Changelog

All notable changes to DocuVoice. Versions before 0.3.3 were shared as ZIP files before this repository existed, so they have no tags or downloads here.

## 0.3.3 (2026-12-19)

First release built and published from this repository.

### Security
- Reviewed against OWASP ASVS 5.0; findings and residual risks are in [docs/SECURITY_REVIEW_ASVS.md](docs/SECURITY_REVIEW_ASVS.md).
- PDF attachments are saved under a sanitised file name. Executable and script types are saved as `.blocked.txt` after a warning.
- PDF XFA forms are disabled.
- The Piper voice downloader follows redirects only to Hugging Face over HTTPS.
- The Windows binary is built with Control Flow Guard and a static C runtime.
- Updated dependencies with known advisories: DOMPurify, Vite, Vitest, rustls, rustls-webpki, tokio, serde_json, url, rusqlite (bundled SQLite) and Tauri 2.13.

### Appearance
- New logo, colour palette and typography, in light and dark themes.
- Larger, more readable text throughout the interface.

### Build and release
- Releases are built by GitHub Actions from the tagged source, with `npm audit` and `cargo audit` gates, SHA-256 checksums and a build-provenance attestation.
- New NSIS installer (per-user, no administrator rights) alongside the portable executable.
- This release is **not code-signed**.

## 0.3.2

- In-app catalogue of all 177 Piper voices, with selected or all-voice downloads, checksum checks and resume.
- Larger, centred playback controls; resizable sidebar; Ctrl + wheel and pinch zoom.
- Narration flow: wrapped lines are joined and the next clip is prepared ahead.
- Word recognition with a bundled English word list; reading assistant with document-only and broader answer modes.
- Scrolling no longer interrupts playback; page numbers and running titles are skipped in narration.
- Details: [upgrade notes](docs/UPGRADE_0.3.2.md), [narration](docs/NARRATION_FIX.md), [reading fixes](docs/READING_FIXES.md), [scrolling](docs/SCROLLING_FIX.md), [large PDFs](docs/LARGE_PDFS.md).

## 0.3.1

- PDF bookmarks and internal links jump to their destination in every page layout.
- Voice picker and Sample button in the playback bar; editable preview line.
- Details: [docs/FIXES_0.3.1.md](docs/FIXES_0.3.1.md).

## 0.3.0

- PDF text extraction uses glyph positions, fixing words that were read letter by letter.
- Speech handles ligatures, soft hyphens and spaced-out headings.
- Dark-theme dropdowns; local reading assistant through Ollama.
- Details: [docs/UPGRADE_0.3.0.md](docs/UPGRADE_0.3.0.md).

## 0.2.0

- PDF outline, thumbnails, comments, attachments, page layouts and read-from-page.
- Piper voice support.
- Details: [docs/READER_AND_VOICES.md](docs/READER_AND_VOICES.md).

## 0.1.1

- Startup diagnostics and a no-GPU launcher for a reported blank window.
- Details: [docs/STARTUP_FIX_0.1.1.md](docs/STARTUP_FIX_0.1.1.md).
