<p align="center">
  <img src="branding/banner.svg" alt="DocuVoice — Read it. Hear it. A private document reader and narrator for Windows." width="100%">
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: Apache 2.0" src="https://img.shields.io/badge/license-Apache--2.0-14A39A"></a>
  <img alt="Platform: Windows 10 and 11, x64" src="https://img.shields.io/badge/platform-Windows%2010%20%7C%2011%20(x64)-1D4E89">
  <img alt="Version 0.3.4" src="https://img.shields.io/badge/version-0.3.4-0B1F33">
  <img alt="Built with Tauri 2, Rust and React" src="https://img.shields.io/badge/built%20with-Tauri%202%20%C2%B7%20Rust%20%C2%B7%20React-5B6B7D">
</p>

# DocuVoice

**DocuVoice reads your PDF, Word and text documents aloud on Windows, and keeps them on your PC.**
It highlights each sentence as it's spoken, remembers where you stopped, and can answer questions about a document using an AI model that runs on your own computer.

<p align="center">
  <img src="docs/images/welcome-light.png" alt="DocuVoice welcome screen" width="49%">
  <img src="docs/images/reader-dark.png" alt="DocuVoice reading view in dark mode" width="49%">
</p>

## Contents

- [Features](#features)
- [Install and run](#install-and-run)
- [Quick start](#quick-start)
- [Voices](#voices)
- [Ask about a document](#ask-about-a-document)
- [Build from source](#build-from-source)
- [Project layout](#project-layout)
- [Limits](#limits)
- [Security and privacy](#security-and-privacy)
- [Code signing policy](#code-signing-policy)
- [Contributing](#contributing)
- [License](#license)

## Features

| | |
|---|---|
| **Read aloud** | Sentence-by-sentence narration with highlighting, pause and resume, speeds from 0.5× to 2×, and click-any-sentence-to-start |
| **Formats** | PDF (up to 256 MB, no page limit), DOCX, Markdown and TXT (up to 30 MB). Markdown opens as a formatted preview. |
| **Reads the content, not the clutter** | Page numbers, running headers and footers, and reference lists are left out of narration |
| **PDF tools** | Single, continuous and facing page layouts; zoom; thumbnails; the PDF's own bookmarks, comments and attachments; clickable internal links |
| **Library** | Imported documents, reading position and bookmarks are saved automatically |
| **Search** | Find any sentence and jump straight to it |
| **Voices** | Windows voices (offline), 177 downloadable Piper voices (offline), optional OpenAI voices (cloud) |
| **Reading assistant** | Ask questions about the document with a local [Ollama](https://ollama.com) model; answers cite page numbers |
| **Comfort** | Light and dark themes, adjustable text size, resizable sidebar, optional wallpaper |
| **Private by default** | No accounts, no telemetry, no ads. Nothing leaves the PC unless you turn on a cloud feature |

## Install and run

**Requirements:** Windows 10 or 11 (64-bit), the [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) (already present on most PCs), and at least one Windows speech voice.

1. Open the [**Releases**](../../releases) page and download `DocuVoice_x.y.z_x64-setup.exe`.
2. Run the installer. It installs for your user account only, so no administrator rights are needed.
3. Start **DocuVoice** from the Start menu.

A portable `DocuVoice-portable.exe` is also attached to each release. To check a download, see [Verifying a download](SECURITY.md#verifying-a-download).

> **Windows blocked the app?** Releases that are not yet code-signed are blocked by Windows Smart App Control and flagged by SmartScreen. Signed releases don't have this problem. Don't turn off Windows protection to run an unsigned build; see [docs/PUBLISHING_WINDOWS.md](docs/PUBLISHING_WINDOWS.md) for the signing status.

## Quick start

1. Click **Open a document**, or drag a PDF, DOCX, Markdown or TXT file onto the window. **Try a sample** opens a built-in example.
2. Press **Play** (or the <kbd>Space</kbd> bar). Click any sentence to start reading from there.
3. Use <kbd>←</kbd> and <kbd>→</kbd> to move one sentence back or forward.
4. Click the **bookmark** button in the player to save the current sentence.
5. Open **Settings** (top right) to choose a voice, a theme or a wallpaper.

Your reading position is saved as you go. Close the app at any time and pick up where you stopped.

## Voices

| Voice source | Works offline | Setup |
|---|---|---|
| **Windows voices** | Yes | None. Add more in *Windows Settings → Time & language → Speech*. |
| **Piper voices** | Yes | Run `scripts\setup-piper.cmd` once (it installs a private Python environment and the English voices), then choose **Piper** in Settings. More languages are in the in-app catalogue. |
| **OpenAI voices** | No | In Settings choose **OpenAI**, paste your own API key, and tick the consent box. Usage is billed by OpenAI. Only the sentences being read are sent, never the file. |

The API key is stored in Windows Credential Manager. Details are in [docs/READER_AND_VOICES.md](docs/READER_AND_VOICES.md).

## Ask about a document

1. Install [Ollama](https://ollama.com) and download a text model, for example `ollama pull llama3.2`.
2. In DocuVoice, click **Ask about document**, then **Connect to Ollama**, and pick the model.
3. Choose **Document only** (answers come strictly from the text) or **Broader explanation**, and ask your question.

DocuVoice talks only to Ollama on your own PC (`127.0.0.1`). Cloud-backed models are excluded. See [docs/UPGRADE_0.3.0.md](docs/UPGRADE_0.3.0.md).

## Build from source

### 1. Install the tools

```powershell
winget install --id OpenJS.NodeJS.LTS --exact --source winget
```
```powershell
winget install --id Rustlang.Rustup --exact --source winget
```
```powershell
winget install --id Microsoft.VisualStudio.2022.BuildTools --exact --source winget --override "--quiet --wait --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"
```

Close and reopen the terminal afterwards. The full walkthrough is in [docs/INSTALL_WINDOWS.md](docs/INSTALL_WINDOWS.md).

### 2. Get the code and run it

```powershell
git clone https://github.com/Vats-Ankur/DocuVoice.git
cd DocuVoice
npm.cmd ci
npm.cmd test
npm.cmd run desktop
```

### 3. Commands

| Command | What it does |
|---|---|
| `npm.cmd ci` | Installs the exact dependencies from `package-lock.json` |
| `npm.cmd run desktop` | Runs the desktop app in development mode |
| `npm.cmd run dev` | Runs only the interface in a browser at `http://127.0.0.1:1420` (no native voices or storage) |
| `npm.cmd test` | Runs the unit tests |
| `npm.cmd run build` | Type-checks and builds the interface |
| `cargo test --locked --manifest-path src-tauri/Cargo.toml` | Runs the Rust backend tests |
| `npm.cmd run package:windows` | Builds the Windows installer into `src-tauri\target\release\bundle\nsis\` |

> **Smart App Control and Rust:** if Smart App Control is on, Windows blocks the small helper programs that `cargo` compiles during a build (*"An Application Control policy has blocked this file"*). The interface commands still work locally. The Windows app is then built by GitHub Actions instead: push a commit, or push a tag such as `v0.3.4` for a release.

## Project layout

```
src/                 React + TypeScript interface (reader, PDF viewer, settings, assistant)
src-tauri/           Rust backend: storage, speech, voice downloads, Ollama bridge
scripts/             Windows helpers: Piper setup, dev and build launchers
tests/               Unit tests (Vitest) and browser workflow checks
docs/                Guides, security review, validation results
branding/            Logo, banner and logo concepts
.github/workflows/   Build, audit, sign and release pipeline
```

How the parts fit together is described in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Limits

- **No OCR.** Scanned PDFs without a text layer can't be read aloud.
- PDF reading order follows the file's text layer, so multi-column pages, tables and formulas may need checking.
- DOCX files are shown as a reflowed reading view, without images or exact Word page layout. Legacy `.doc` files must be saved as `.docx` first.
- Password-protected documents are not supported.
- For very large PDFs, search and document questions cover the pages prepared so far. See [docs/LARGE_PDFS.md](docs/LARGE_PDFS.md).
- Windows only. macOS and Linux speech and credential storage are not implemented.

## Security and privacy

- **Privacy policy:** [PRIVACY.md](PRIVACY.md). No accounts, analytics or telemetry.
- **Report a vulnerability:** privately, as described in [SECURITY.md](SECURITY.md).
- **Security review (OWASP ASVS 5.0):** [docs/SECURITY_REVIEW_ASVS.md](docs/SECURITY_REVIEW_ASVS.md).
- **Design notes:** [docs/SECURITY.md](docs/SECURITY.md).

Every release is built by GitHub Actions from the tagged source and comes with SHA-256 checksums and a build-provenance attestation.

## Code signing policy

Windows releases are built only by the GitHub Actions workflow in this repository, from the tagged source.

**Status: releases are not code-signed yet.** The project plans to sign its Windows releases through SignPath Foundation, subject to its approval. The policy below applies to signed releases:

Free code signing provided by [SignPath.io](https://about.signpath.io), certificate by [SignPath Foundation](https://signpath.org).

- **Committers and reviewers:** [Ankur Vats](https://github.com/Vats-Ankur)
- **Approvers:** [Ankur Vats](https://github.com/Vats-Ankur)

Only files built from this repository's source will be signed (`docuvoice.exe` and the installer), and every signing request must be approved by hand. See [docs/PUBLISHING_WINDOWS.md](docs/PUBLISHING_WINDOWS.md).

**Privacy:** this program won't transfer any information to other networked systems unless the user explicitly asks for it or turns on an optional cloud feature (see [PRIVACY.md](PRIVACY.md)).

## Contributing

Bug reports and pull requests are welcome. Please see [CONTRIBUTING.md](CONTRIBUTING.md). For security problems, use the private route in [SECURITY.md](SECURITY.md) instead of a public issue.

## License

DocuVoice is free and open-source software under the [Apache License 2.0](LICENSE). Copyright 2026 Ankur Vats and the DocuVoice contributors.

**You may** use it for any purpose, including commercially, and copy, modify and redistribute it, free of charge.

**You must**, when you redistribute it or something built from it, keep the copyright, licence and [NOTICE](NOTICE) files and say what you changed. You may not present the original work as your own.

**You may not** use the name "DocuVoice" or its logo for a modified version; see [TRADEMARKS.md](TRADEMARKS.md).

**No warranty.** The software is provided "as is". The authors are not liable for damages arising from its use, to the extent the law allows (sections 7 and 8 of the licence).

Versions up to 0.3.3 were published under the MIT License and remain available under it.

Third-party components keep their own licences:

- Bundled libraries (pdf.js, React, Tauri, DOMPurify, mammoth, marked and others): [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), with full texts in [THIRD_PARTY_LICENSES.txt](public/licenses/THIRD_PARTY_LICENSES.txt) and in the app under *Settings → About and licences*
- English word list derived from CMUdict: [licenses/CMUdict.txt](licenses/CMUdict.txt)
- Piper voice models are downloaded separately, and each has its own licence (shown in its model card)
- OpenAI and Ollama are separate products with their own terms

## Release notes

Licence and compliance review: [docs/LICENSE_COMPLIANCE.md](docs/LICENSE_COMPLIANCE.md).

Full history: [CHANGELOG.md](CHANGELOG.md). Downloads: [Releases](https://github.com/Vats-Ankur/DocuVoice/releases).

[0.3.2 controls and voice downloads](docs/UPGRADE_0.3.2.md) · [Large PDFs](docs/LARGE_PDFS.md) · [Scrolling and margins](docs/SCROLLING_FIX.md) · [Reading fixes and assistant](docs/READING_FIXES.md) · [Narration flow](docs/NARRATION_FIX.md) · [0.3.1 fixes](docs/FIXES_0.3.1.md) · [0.3.0 upgrade](docs/UPGRADE_0.3.0.md)
