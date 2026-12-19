# DocuVoice 0.3.0 — text, voices, and local reading assistant

## Install this update

Close DocuVoice. Extract the entire Windows ZIP into a new folder. Keep `DocuVoice.exe` and `WebView2Loader.dll` together and run the EXE. WebView2 remains required. The app uses the same per-user application data folder as v0.2.0. This is an unsigned development build; signing and SmartScreen reputation are not changed by this update.

Open the source ZIP in your IDE using `DocuVoice.code-workspace`. Follow `docs/INSTALL_WINDOWS.md`; run `npm ci`, `npm test`, `npm run desktop`, or `npm run package:windows` to build an installer on Windows.

## Dark-theme dropdowns

Select controls, option rows, selected options and option groups now have explicit dark background and light foreground colors, plus the native dark color scheme. This applies to layouts, zoom, voices, speed and the new model selector. Browser computed styles were checked; Windows WebView2 native popup rendering still needs a Windows check.

## Words and fonts

The earlier PDF extraction inserted a space after every text fragment. Some PDFs encode letters or parts of a word as separate fragments, producing spelled-out text. Extraction now uses positions to decide when a separator belongs between fragments. The same text builder supplies the offsets used for sentence highlighting.

Speech also expands standard typographic ligatures (for example, ﬁ → fi) and removes soft hyphens. **Voice settings → Repair spaced letters in narration** joins runs of at least four isolated letters, such as `F O R E W O R D`. Common uppercase section headings are normalized for narration. The setting can be turned off for intentional spelling and letter lists; short sequences such as `A P I` are retained. It is a heuristic and cannot distinguish every intentionally spaced initialism from a word.

Open **Narration text preview** in Voice settings to inspect the current sentence. **Preview this voice** now uses that sentence, so you can check pronunciation with the actual text. Source text and document appearance are retained; speech normalization does not change highlight offsets.

### Format and extraction boundaries

| Input | Supported behavior |
| --- | --- |
| Text-based PDF | Unicode extraction plus geometric word assembly; embedded fonts remain rendered by PDF.js |
| DOCX | Extracts underlying text into a reflowed view; speech is independent of the visual font |
| TXT | UTF-8 and BOM-marked UTF-16 text |
| Legacy `.doc` | Convert in Word or LibreOffice using Save As `.docx`, then import; direct `.doc` parsing is not included |
| Scanned PDF / text as outlines | Requires OCR before import; OCR is not included |
| PDF without usable Unicode mappings | Re-export from the original document with valid text mappings or run OCR |
| Complex columns, rotated text, mathematical notation | Reading order and pronunciation can still require manual checking |

No app can guarantee accurate extraction from every font/PDF encoding. A visual screenshot is not enough to verify the affected PDF's internal text mapping. If a heading still spells out, compare its narration preview and provide the affected PDF page for diagnosis. Repaired extraction may change sentence boundaries, so check saved sentence bookmarks in older documents.

Choose a voice that supports the document's language. More fonts installed on Windows do not fix missing Unicode mappings inside a PDF.

## More voice choices

| Voice source | How to add/select | Requirements |
| --- | --- | --- |
| Windows | Install speech voices in Windows language/speech settings, then choose Refresh Windows voices | Installed voices supported by the Windows speech API; offline after installation |
| OpenAI | Voice settings → OpenAI; choose Marin, Cedar, Coral, Alloy or another listed voice, select a delivery style, save your API key and enable session consent | Internet, your own API key and separately billed usage; narration text is sent to OpenAI |
| Piper | Run `scripts/setup-piper.cmd` once, open the voices folder, copy matching `.onnx` and `.onnx.json` files, and Refresh voices | Compatible Piper model, its license and the optional Python runtime; offline after setup |

OpenAI API voices are not guaranteed to be the same voices as the ChatGPT product. Ollama's text models do not replace the TTS engine. Additional providers such as Azure Speech or other local neural TTS engines require their own adapters; they are not implemented in this build. Piper setup and folder instructions remain in `docs/READER_AND_VOICES.md`.

## Local Ollama assistant: Windows setup

1. Install Ollama from https://ollama.com/download/windows using the Windows installer.
2. Download a local text model. A small starting option is:

```powershell
ollama pull llama3.2:3b
```

For a smaller model, use `llama3.2:1b`; quality and speed vary with the model and your RAM/GPU. Model downloads need internet and storage; no model weights are bundled with DocuVoice.

3. To keep Ollama cloud features disabled, create a user environment variable from PowerShell:

```powershell
[Environment]::SetEnvironmentVariable('OLLAMA_NO_CLOUD', '1', 'User')
```

Quit Ollama completely from its system-tray menu, then restart it from Start so it receives the new variable. Ollama documents that its logs show `Ollama cloud disabled: true` after this setting takes effect. Keep the default local listening address; do not expose the server to the network.

4. Confirm that the service and installed models are available:

```powershell
ollama list
Invoke-RestMethod http://127.0.0.1:11434/api/tags
```

5. In DocuVoice, open a document and select **Ask about document → Connect to Ollama**. Choose an installed model.
6. Choose **Current page / reading view** for summaries or **Matching passages across document** for keyword-based questions. Preview the document text that will be sent.
7. Ask a question, for example: “Explain this concept with an Azure security example” or “Suggest follow-up questions to investigate.”

### What the assistant does

The native app calls Ollama at the fixed loopback address `127.0.0.1:11434`. It lists installed models and sends your question plus selected document excerpts. It bypasses network proxies, follows no redirects and rejects models identified as cloud-backed. Ollama itself must be configured for local-only use as described above.

Current-page context and matching excerpts are bounded to 12,000 characters. Document matching is lexical, not an embeddings-based index or an exhaustive whole-book analysis. The UI previews what is supplied and shows source-page buttons. Page references generated by the model are not automatically verified.

Answers are displayed as text, with no executable HTML. The assistant has no tools for running commands, fetching websites or modifying files. Each question is independent; chat history is not saved. Requests have a 120-second timeout; closing the panel discards the answer but may leave the request running until completion or timeout.

This is local document Q&A, explanation and research planning. It does not retrieve current internet sources or independently fact-check the model. A future web-research feature would require an explicitly enabled search service and source-verification workflow.

### Official references

- Ollama Windows: https://ollama.com/download/windows
- Ollama chat API: https://docs.ollama.com/api/chat
- Local model listing: https://docs.ollama.com/api/tags
- Local-only mode and Windows configuration: https://docs.ollama.com/faq
- Example local model: https://ollama.com/library/llama3.2:3b

## Validation and remaining checks

The source includes unit tests for glyph joining, source offsets, spaced-letter repair, ligatures and bounded research context. Browser workflows cover previous PDF features, dark option colors, narration preview and assistant interaction with a simulated native bridge. These tests do not establish real Ollama inference quality or native Windows voice behavior.

The Windows EXE is cross-compiled. Windows startup, real speech, local-model inference, SmartScreen behavior and the exact PDFs shown in your screenshots still need testing on Windows. No new code-signing identity or security certification is included.
