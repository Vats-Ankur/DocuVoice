# DocuVoice technical architecture

DocuVoice 0.1.0 is a Windows-first Tauri desktop application. React renders the document and player UI inside WebView2. Rust owns application-data storage, SQLite, Windows voice synthesis, credential storage, and outbound OpenAI requests. No application server is required because users supply their own API key.

## Technologies and responsibilities

| Technology | Responsibility | Where to look |
| --- | --- | --- |
| Tauri 2 | Native window, bundled web assets, frontend/native IPC, installer | `src-tauri/tauri.conf.json` |
| React and TypeScript | UI components and typed document state | `src/App.tsx`, `src/components/` |
| Vite | Development server and production asset bundling | `vite.config.ts` |
| CSS custom properties | Themes, layout, reading typography | `src/styles.css` |
| Zustand | UI preferences and settings-dialog state | `src/lib/store.ts` |
| PDF.js | PDF parsing, canvas rendering, positioned text layer | `src/lib/parser.ts`, `src/components/PdfViewer.tsx` |
| Mammoth | DOCX to semantic HTML | `src/lib/parser.ts` |
| DOMPurify | Allowlist sanitization before HTML rendering | `src/lib/parser.ts` |
| Intl.Segmenter | Locale-aware sentence boundaries | `src/lib/segments.ts` |
| Rust and windows crate | Installed voices and WinRT WAV synthesis | `src-tauri/src/lib.rs` |
| rusqlite and bundled SQLite | Metadata and preferences | `src-tauri/src/lib.rs` |
| keyring | Windows Credential Manager access | `src-tauri/src/lib.rs` |
| reqwest and rustls | HTTPS request to the fixed OpenAI speech endpoint | `src-tauri/src/lib.rs` |
| OpenAI gpt-4o-mini-tts | Optional neural cloud narration | `synthesize` native command |
| Vitest and jsdom | Unit tests | `tests/` |
| Lucide React | UI icons | `src/App.tsx` |

Tailwind was proposed in the planning discussion. This implementation uses plain CSS with theme variables to keep the small interface easier to maintain. React state owns document and playback state; Zustand owns cross-component UI preferences. These are deliberate implementation simplifications.

## Import and parsing

The user selects or drops a file. The frontend checks its extension and per-format size limit (256 MiB for PDF, 30 MiB for DOCX/TXT). TXT is decoded as UTF-8, or UTF-16 when a byte-order mark is present. DOCX is checked for central-directory size limits, converted with Mammoth, and sanitized with DOMPurify. Links, scripts, event handlers, frames, and resource-loading elements are excluded. The exact displayed text is then segmented and wrapped in `data-segment` spans, including sentences that cross bold/italic nodes.

PDF.js extracts each page's text and retains character offsets. The current visible page is rendered to a canvas with a matching text layer. Browser Range rectangles mark the intersecting text for the active sentence. Coordinates are recalculated after rendering at a new zoom. Only one page canvas is retained; extracted text from all supported pages is kept in memory.

Each segment has an id, text, page, and start/end offsets. Long sentences are split into chunks of at most 1,800 UTF-16 code units to bound synthesis requests. Stable document ids are SHA-256 hashes of imported bytes. Sentence ids are deterministic for a given parser output but are not durable across arbitrary parser upgrades.

## Playback

`Narrator` manages idle, loading, playing, paused, and finished states. Windows mode synthesizes a sentence into a WAV stream using `Windows.Media.SpeechSynthesis.SpeechSynthesizer`. Work runs on a worker thread with explicit WinRT apartment initialization. The bytes are returned as base64 and played by an HTML audio element. Playback rate is applied to the audio element; pause preserves the audio position.

OpenAI mode uses the same player. Rust checks session consent, retrieves the key from Credential Manager, validates voice choices, and sends the text to a fixed HTTPS endpoint. Errors are mapped to user-facing messages without returning server payloads or keys. Responses are size-limited. WAV avoids a separate audio codec dependency.

A generation counter prevents an old request from starting audio after Stop, a document switch, or a new selection. Pause during synthesis preserves the paused state. The session cache is bounded to 24 MB. It is keyed by provider, voice, style, and text, and is never written to disk implicitly. Requests are sequential; gaps between uncached sentences are an acknowledged limitation. A paid request already sent may finish after cancellation.

## Persistence

The SQLite `settings` table stores validated JSON values under exactly two allowed keys, `library` and `preferences`. `PRAGMA user_version=1` identifies the initial schema. Library entries contain the document hash, display name, type, size, last-open time, current sentence index, sentence count, and bookmarks. Imported source bytes are copied to the app-specific `documents` directory using the document hash as the filename.

The backend accepts no arbitrary filesystem paths. File reads/deletes require a 64-character hexadecimal id. Parameterized SQLite queries avoid SQL string interpolation. Frontend library writes are serialized to prevent an older asynchronous write from overwriting new progress. The app stores progress on sentence changes, not just on exit.

The browser UI preview intentionally substitutes IndexedDB for file bytes and localStorage for metadata. It cannot exercise the native storage and credential implementation.

## Scope and future extensions

Implemented: offline Windows voices, optional OpenAI voice selection, PDF/DOCX/TXT, sentence highlights, local library, search, bookmarks, theme and speed preferences, keyboard controls, installer configuration, sample files, tests, and build automation.

Deferred: OCR, legacy DOC conversion, cloud sync, mobile support, AI summaries, audio export, downloaded neural models, precise word timings, background prefetch, and native adapters for other operating systems. A local Kokoro provider can later implement the same audio-generation contract. Word-level highlighting needs audio-to-text timing metadata; UI timers alone are insufficient.

## Primary documentation

- Tauri prerequisites: https://v2.tauri.app/start/prerequisites/
- Tauri Windows distribution: https://v2.tauri.app/distribute/windows-installer/
- React: https://react.dev/
- Vite: https://vite.dev/guide/
- PDF.js: https://mozilla.github.io/pdf.js/
- Mammoth: https://github.com/mwilliamson/mammoth.js
- DOMPurify: https://github.com/cure53/DOMPurify
- Windows speech synthesis: https://learn.microsoft.com/en-us/uwp/api/windows.media.speechsynthesis.speechsynthesizer
- OpenAI speech guide: https://developers.openai.com/api/docs/guides/text-to-speech
- SQLite: https://www.sqlite.org/docs.html

The dependency lockfiles, rather than the broad version ranges in the manifest, record the exact versions used for this delivery.

## Progressive large PDFs

PDFs over 500 pages or 30 MiB use `ProgressivePdf`. The requested page is prepared with nearby pages used for running-header/footer evidence. Foreground navigation and narration have priority over the sequential background queue. Background extraction yields between pages and can be paused. Search and Ollama context use the cached sentence snapshot, with this scope shown in the UI.

Sentence identities encode page and source character offset, independent of preparation order. Library narrationVersion 4 stores these identities; smaller documents retain version 3 and its migration logic. Narration asks the source for a segment or its neighbor and skips empty pages. Stop aborts empty-page traversal and discards late text/audio results.

`ProgressivePdfWorkspace` estimates unmeasured page sizes and measures nearby pages on demand. Continuous layouts mount only the visible rows and a small overscan region; geometry corrections preserve the viewport anchor. Text cache eviction retains currently mounted pages; revisiting other pages recreates the same positions. PDF.js page cleanup releases render resources when viewers unmount.

Desktop storage uses 1 MiB base64 chunks for files above 8 MiB, avoiding a whole-file JSON number array. The Rust backend checks format signature, total size, offsets, and chunk size, computes SHA-256 incrementally, then renames a completed temporary file. Failed imports are aborted and abandoned import files are removed on the next launch. Reopen also reads bounded chunks. The frontend and PDF worker still hold document byte buffers; the 256 MiB ceiling is deliberate.
