# DocuVoice 0.3.2 — Security review (OWASP ASVS 5.0 and secure coding)

Review date: 19 December 2026. Scope: the full source in this folder. That covers the React/TypeScript renderer (`src/`), the Tauri 2 / Rust backend (`src-tauri/`), the helper scripts (`scripts/`) and the CI pipeline (`.github/`).
Method: a manual source review against the OWASP ASVS 5.0 chapters that apply to a desktop app with an embedded WebView. Each threat was traced from the untrusted input to the place it is used. The untrusted inputs are the bytes of a document, PDF annotations and attachments, model and network responses, and values read back from local storage.

## Threat model in one paragraph

DocuVoice opens documents that the user did not write, so every PDF, DOCX or TXT is hostile input. The renderer is a WebView. If an attacker can run script in it, they can call the app's commands. So the important boundaries are: (1) document → HTML/canvas, (2) renderer → native commands (IPC), (3) native → disk, child processes and network, and (4) the build → the binary users download. Authentication, sessions and multi-user access control (ASVS V6–V8) don't apply: the app is single-user and has no server.

## What was already done well

| Area | ASVS | Evidence |
|---|---|---|
| Content Security Policy blocks inline/remote script, objects, frames and form posts | V3.4 | `tauri.conf.json` `security.csp` |
| HTML from DOCX/TXT is sanitised with an allowlist (no attributes, no links or images) | V1.2, V1.3 | `safeHtml()` in `src/lib/parser.ts` |
| PDF JavaScript and actions are never executed; only internal links are followed | V1.3 | `PdfViewer.tsx`, `pdfDestination.ts` |
| Native commands validate everything: SHA-256 ids (no path traversal), storage-key allowlist, size limits, magic-byte checks | V1.1, V1.5, V2.2 | `lib.rs`, `imports.rs` |
| SQL uses bound parameters only | V1.2.4 | `storage_get` / `storage_set` |
| Resource limits on every parser and transfer: file sizes, ZIP entry and expansion limits, chunk sizes, response caps, timeouts | V2.4, V5.2 | `archive.ts`, `imports.rs`, `ollama_json`, `synthesize` |
| The OpenAI API key is kept in Windows Credential Manager, never in files or storage, and never returned to the renderer | V11.4, V13.3 | `save_api_key`, `has_api_key` |
| Cloud text transfer needs per-session consent that the native side enforces | V14.2 (data protection) | `cloud_consent` / `cloud_enabled` |
| Outbound HTTP: TLS via rustls, fixed hosts, redirects disabled, no proxy for localhost Ollama | V12.1, V12.3 | `reqwest` client builders |
| Child processes: fixed interpreter, `python -I` (isolated mode), arguments not shell-parsed, window hidden, time and size bounded | V1.2.5 (OS command injection) | `piper_speech`, `download_piper_voice` |
| Model answers are rendered as text, never as HTML; the prompt treats document text as untrusted data | V1.3 | `ResearchAssistant.tsx`, `research_prompt` |
| The installer bootstrap verifies the SHA-256 hash and Authenticode publisher before running a downloaded installer | V15.2 | `setup-piper.ps1` |

## Findings and fixes in this revision

| # | Severity | Finding | ASVS | Fix |
|---|---|---|---|---|
| 1 | **Medium** | **PDF attachments were saved under the attacker's filename.** A PDF could carry `invoice.exe`, `report.pdf.lnk`, `x.hta` or a right-to-left-override name, and "Save attachment" wrote it as-is to Downloads, one double-click away from running. | V5.4 (file download), V5.3 | New `src/lib/attachments.ts`. It strips paths, control and bidi characters, and Windows reserved names. Executable and script types (including double extensions) are saved as `name.ext.blocked.txt` after a warning, and the blob type is forced to `application/octet-stream`. Unit tests are in `tests/attachments.test.ts`. |
| 2 | Low | pdf.js was left on its default for `enableXfa` (interactive XFA forms). The `eval`-based font path behind CVE-2024-4367 no longer exists in the bundled pdf.js 6.x, and the CSP blocks `eval` in any case. | V3.4, defence in depth | `getDocument({enableXfa:false, …})`; pdf.js kept current by Dependabot. |
| 3 | Low | The Piper downloader accepted a redirect to **any** HTTPS host, and the downloaded file was checked only against the catalogue's MD5. | V12.3, V15.2 | Redirects must stay on `huggingface.co` / `hf.co`. Voice keys are also syntax-checked. The MD5 check remains (it's the only hash the upstream catalogue publishes); see the residual risks below. |
| 4 | Medium | **Supply chain / CI.** `npm audit` reported a high-severity advisory in DOMPurify (the HTML sanitiser) and critical ones in the Vite/Vitest build tools. Actions were pinned to movable tags, there was no dependency audit and no Dependabot, credentials were persisted in the checkout, and there was no signing, checksums or provenance. The shipped binary was cross-compiled with the GNU toolchain and is unsigned. | V15.1, V15.2 | `windows-build.yml` now pins every action to a commit SHA, runs `npm audit` and `cargo audit`, and builds with the MSVC target. On a `v*` tag it signs the app **and** the installer (SignPath), writes `SHA256SUMS.txt`, adds a Sigstore build-provenance attestation and opens a draft GitHub Release. `.github/dependabot.yml` was added. DOMPurify was updated to 3.5.1, Vite to 6.4.6 and Vitest to 5.x; `npm audit` now reports 0 vulnerabilities. |
| 5 | Low | Windows exploit mitigations: Control Flow Guard was not enabled. | V15.3 (secure build) | `.cargo/config.toml` adds `-C control-flow-guard` (ASLR, DEP and high-entropy VA are already defaults for MSVC). |
| 6 | Info | The installer had no publisher, copyright or licence metadata, and installed for all users by default. | V15.1 | `tauri.conf.json` now sets the publisher, copyright, category, licence page and a per-user install (no admin prompt). `tauri.microsoftstore.conf.json` handles the Store's offline WebView2 requirement. |
| 7 | Info | There was no published vulnerability-disclosure route. | V15.1.1 | A root `SECURITY.md` was added, pointing to GitHub private vulnerability reporting. |

## Residual risks (accepted or for later)

* **Parsers are not a sandbox.** pdf.js and mammoth run in the renderer and could have memory-safety or logic bugs. Keep dependencies current (Dependabot), and consider fuzzing the parsers with the sample corpus before 1.0.
* **Piper model integrity relies on MD5** from the upstream catalogue. Better options: pin downloads to a fixed Hugging Face commit (`/resolve/<commit>/`) instead of `main`, and store SHA-256 in `piper-voices.json`.
* **`pip install piper-tts==1.4.2` does not pin hashes of transitive packages.** Generate a `requirements.lock` with `pip-compile --generate-hashes` and install with `--require-hashes`.
* **Local data is not encrypted at rest.** Library copies and settings in `%APPDATA%\app.docuvoice.desktop` are protected only by Windows account permissions. This is documented in `docs/SECURITY.md`.
* **The `core:default` Tauri capability** is broader than the app needs (the renderer only calls the app's own commands). Narrowing it should be tested on a native build first, because some window and event defaults are used internally.
* **The CSP keeps `style-src 'unsafe-inline'`.** It's needed for React inline styles and pdf.js text layers, and it can't run script, so the risk is CSS-only.
* **No auto-updater.** Releases are manual, so users must download new versions from GitHub or the Store. If an updater is added later, it must verify signatures (Tauri updater with minisign keys).

## How to re-verify

```
npm ci && npm test && npm run build
npm audit --omit=dev --audit-level=high
cargo test --locked --manifest-path src-tauri/Cargo.toml
cargo install cargo-audit --locked && cargo audit --file src-tauri/Cargo.lock
```
After a signed release: `Get-AuthenticodeSignature .\DocuVoice_*_x64-setup.exe` must show `Valid`, and `gh attestation verify <file> --repo <owner>/<repo>` must succeed.
