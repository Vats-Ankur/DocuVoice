# Validation and acceptance testing

This is a development test release. Automated browser checks do not establish native Windows behavior or commercial readiness.

## Completed checks

- TypeScript strict compilation and Vite production build.
- 13 unit tests: sentence offsets and Unicode; long-segment bounds; saved-index validation; HTML sanitization; formatting-spanning sentence anchors; nested list handling; file-type rejection; DOCX archive limits; stale speech cancellation; pause/resume while synthesis is pending.
- Six browser workflow groups using Playwright: TXT and simulated speech controls; persistence across reload; themes, voice dialog and independent previews; DOCX import with inline formatting; PDF canvas/text highlighting with zoom and page navigation; document search.
- Browser workflow tests reported no unhandled page errors. Speech was simulated in these UI tests; no claim of audible narration validation is made.
- PDF.js was updated after the initial production dependency audit identified a security advisory. The final production dependency audit is recorded with the delivery.

The native compilation result, artifact sizes, and checksums are recorded in the delivery's BUILD_INFO.txt and SHA256SUMS.txt.

## Not exercised here

- Installing and running the executable on a real Windows machine.
- Audible output from Windows speech voices and mid-sentence native pause/resume.
- Windows Credential Manager integration at runtime.
- Live OpenAI synthesis, account access, API billing, latency, or rate limiting.
- A broad corpus of unusual PDFs, malicious parser inputs, multilingual documents, accessibility tools, high-DPI multi-monitor setups, or a broad corpus of large real-world documents.
- Native memory/CPU targets, installer upgrade/uninstall behavior, signing reputation, and fully disconnected installation.

## Windows acceptance checklist

1. Extract the portable package and check its hash. Confirm WebView2 is installed. Launch DocuVoice.
2. Import each sample file. Confirm PDF pages and DOCX formatting are visible.
3. Choose a Windows voice. Disconnect networking. Confirm Play, Pause, Resume, Stop, sentence jumps, and voice preview work.
4. Change playback speed while speaking. Verify it changes speed without restarting the sentence.
5. Click sentences on two PDF pages, zoom, and verify the yellow highlight follows the spoken text.
6. Add bookmarks and close/reopen the app. Reopen the document and verify the saved sentence and bookmarks.
7. Try an image-only PDF. Confirm the app displays a no-text/OCR notice instead of claiming it can narrate the page.
8. Test a technical PDF with columns. Check extraction order before relying on unattended narration.
9. Optionally test OpenAI with a short sample, your own key, and consent enabled. Verify no request is possible before consent. Check 401/429 behavior using appropriate test conditions without exposing a key.
10. Remove the API key and a document. Verify the original file remains intact.

## Reproducing automated checks

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run build
npx.cmd playwright install chromium
npm.cmd run test:e2e
cargo test --manifest-path src-tauri/Cargo.toml
```

Run native tests on Windows. The E2E script starts and stops its own Vite server; close other sessions on port 1420 first. `CHROMIUM_PATH` can point to a compatible local browser binary for UI test automation. The CI workflow produces build artifacts and does not perform audible speech testing.

## Large-PDF update, September 27, 2026

69 JavaScript unit tests pass, including demand extraction, stable source IDs after eviction, foreground access while preparation is paused, cancellation, cross-page narration, and chunked storage above 30 MiB. The 1,200-page browser fixture opens with only the selected page prepared. All four layouts pass jumps to page 1,100, bottom-passage following, manual scrolling, and narration into page 1,101. Reopening saved positions and bookmarks, thumbnail paging, switching documents, and a 31 MiB PDF import pass without browser errors. Prior scrolling and margin-migration regressions also pass.

Production startup/CSP and voice-catalogue UI checks pass with simulated IPC. The Windows x64 release executable is cross-compiled. These checks do not establish native Windows memory limits or audible voice quality. See `qa/large-pdf.json` for the browser report.
