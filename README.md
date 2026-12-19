# DocuVoice

A Windows desktop document reader with synchronized sentence narration, local bookmarks, and optional OpenAI voices. Version 0.3.3 adds security hardening (see the security review below) and a new visual identity. Signed builds are produced by CI; see the publishing guide.

See [word recognition and reading assistant update](docs/READING_FIXES.md) for the latest fixes and installation instructions.

See [large PDF support](docs/LARGE_PDFS.md) for the latest update. The [scrolling and margin narration fixes](docs/SCROLLING_FIX.md) are also included.

## Open in your IDE

Extract the complete source ZIP to a normal folder, such as `C:\Projects\DocuVoice`. Open `DocuVoice.code-workspace` in VS Code, or open the root folder in your preferred IDE. Do not open the ZIP itself as a project.

```powershell
npm ci
npm test
npm run desktop
```

Install Node.js, Rust, Microsoft C++ Build Tools, and WebView2 first. Follow [Windows installation](docs/INSTALL_WINDOWS.md) for the exact steps. Node.js and Rust are needed to develop the project; end users running the compiled app do not need them.

See [Reader and voices guide](docs/READER_AND_VOICES.md) for the new panels, four layouts, page-based narration, and optional Piper setup.

See [0.3.0 upgrade and Ollama guide](docs/UPGRADE_0.3.0.md) for text repair, dark dropdown fixes, voice previews and local document questions.

See [0.3.1 navigation and voice fixes](docs/FIXES_0.3.1.md) for bookmark links, clickable contents pages and voice samples.

See [0.3.2 controls and voice downloads](docs/UPGRADE_0.3.2.md) for the full Piper catalogue, sidebar resizing and gesture zoom.

See [Narration flow fix](docs/NARRATION_FIX.md) for wrapped-line reading, next-clip preparation and saved-position migration.

## Included features

- Import PDF, DOCX, and TXT from the file picker or drag-and-drop. Large PDFs open progressively; no fixed page-count cap.
- Local library with imported copies, saved sentence position, and bookmarks.
- Embedded PDF bookmark tree, lazy thumbnails, read-only comments and attachment export.
- Single, continuous, facing and continuous-facing layouts; page entry and read from page.
- Optional downloadable Piper voice pairs with a dedicated per-user folder.
- PDF canvas rendering and text-range highlighting, page navigation, and zoom.
- Sanitized, reflowed DOCX reading view; TXT reading view with adjustable font size.
- Sentence search, click-to-read, keyboard playback shortcuts, light/dark modes.
- Windows installed voices synthesized into WAV audio with real pause/resume.
- Optional OpenAI `gpt-4o-mini-tts` voices, voice previews, and delivery presets.
- User-supplied OpenAI key stored in Windows Credential Manager; session-specific cloud consent.
- SQLite persistence and a bounded in-memory audio cache.

## Commands

| Command | Purpose |
| --- | --- |
| `npm ci` | Install exact JavaScript dependencies from package-lock.json |
| `npm run desktop` | Run the native desktop development app |
| `npm run dev` | Run browser UI preview at http://127.0.0.1:1420 |
| `npm test` | Run parser, segmentation, archive-limit, and speech-cancellation tests |
| `npm run build` | Type-check and build the frontend |
| `cargo test --manifest-path src-tauri/Cargo.toml` | Run native unit tests on Windows, after the frontend build |
| `npm run package:windows` | Build a Windows NSIS installer |

On Windows you can also double-click `scripts\start-dev.cmd` or `scripts\build-windows.cmd` after installing the prerequisites.

## Read and listen

1. Open the app and select **Try a sample**, or import a document from `samples`.
2. Open **Voice settings** and choose a Windows voice.
3. Click Play. Click a sentence to begin reading there.
4. Space toggles playback; Left/Right arrow keys jump sentences when a form control is not focused.
5. Stop retains the current position. Previous/Next are sentence jumps, not timed skips.
6. Add a bookmark using the bookmark button beside the voice control.

For OpenAI narration, choose OpenAI in Voice settings, save your own API key, and enable text transmission for the current app session. API usage is separately billed. Voice previews also call the API in cloud mode. No key or subscription is included. Generated voices are AI-generated.

## Browser preview differences

The browser preview uses IndexedDB/localStorage and locally advertised Web Speech voices. It does not use SQLite, Windows Credential Manager, or native WAV synthesis. OpenAI and Piper are disabled in this preview. Browser pause/resume depends on the browser engine. The native Windows app is the primary deliverable.

## Limits

- PDFs up to 256 MiB with no fixed page-count cap; DOCX/TXT up to 30 MiB. 100 library entries and 80 MiB declared expanded DOCX size.
- PDFs over 500 pages or 30 MiB use progressive preparation and bounded text caches. Search and document questions cover currently cached text, not necessarily the entire book. See the large-PDF guide.
- No OCR, legacy `.doc` conversion, faithful Word page layout, images in DOCX, word-level timing, audio export, or downloadable Kokoro engine yet.
- PDF reading order follows text extraction; columns, formulas, and tables need manual checking.
- Password-protected PDF/DOCX documents are not supported in the interface.
- Audio is generated one sentence at a time, with one clip prepared ahead during playback. Slow synthesis or short sentences can still produce gaps.
- Stopping playback discards late responses; an already-submitted cloud request may still be billed.
- Offline operation requires WebView2 and a Windows voice to be installed. The installer may need internet to install WebView2 if it is missing.
- macOS/Linux native speech and credential adapters are not implemented.

See [architecture](docs/ARCHITECTURE.md), [privacy and security](docs/SECURITY.md), and [validation results](docs/VALIDATION.md). The dependency lockfiles are included. Review third-party notices before redistributing.

## Security, privacy and downloads

* Security review: [docs/SECURITY_REVIEW_ASVS.md](docs/SECURITY_REVIEW_ASVS.md) · Reporting vulnerabilities: [SECURITY.md](SECURITY.md)
* Privacy policy: [PRIVACY.md](PRIVACY.md)
* Signing and publishing steps: [docs/PUBLISHING_WINDOWS.md](docs/PUBLISHING_WINDOWS.md)

### Code signing policy

Windows releases are built only by the GitHub Actions workflow in this repository, from the tagged source.
Free code signing provided by [SignPath.io](https://about.signpath.io), certificate by [SignPath Foundation](https://signpath.org).

* Committers and reviewers: members of this repository's maintainers team
* Approvers: the repository owner
* Every release is approved manually before it is signed. Only binaries built from this repository's source are signed.

This program won't transfer any information to other networked systems unless the user explicitly asks for it or turns on an optional cloud feature (see [PRIVACY.md](PRIVACY.md)).
