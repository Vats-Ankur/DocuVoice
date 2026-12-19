# Large PDF update — DocuVoice 0.3.2

## Install

Close DocuVoice. Extract `DocuVoice-Large-PDF-Update.zip` and replace `DocuVoice.exe` in your existing application folder with the included executable. Keep the included notices with the application. Start it normally and import your PDF again if the earlier version rejected it. Existing documents, preferences, bookmarks, and downloaded voices stay in the per-user application data folder. Piper setup does not need to be repeated.

The full Windows ZIP is also updated for a fresh installation. This remains an unsigned Windows x64 test build.

## What changed

- The fixed 500-page rejection is removed. PDFs may be up to 256 MiB (shown as 256 MB in the app).
- A PDF over 500 pages or 30 MiB opens with its current page prepared. Nearby pages help identify running titles and page numbers. Remaining pages are prepared in the background.
- Enter any page number immediately, use embedded PDF bookmarks or links, or scroll through a continuous layout. Newly visited pages are prioritized.
- Narration loads the next passage or page on demand. A saved reading position or bookmark keeps the same identity regardless of preparation order.
- The progress strip shows prepared and searchable page counts. Pause/resume preparation whenever needed; visiting or narrating a page still works while background preparation is paused.
- Continuous layouts render only a small region around the viewport. Thumbnail navigation shows batches of 50 pages.
- Large-file storage and reopening use small desktop transfers rather than copying the whole file into a JSON byte array.

## Practical limits

The sentence cache has an estimated 32 MiB budget, plus a small raw-text neighborhood cache. Background preparation pauses near that budget; on-demand pages can replace older cached pages. Visible pages stay available. A very text-heavy page may exceed the estimate temporarily; pages with over two million extracted characters show a preparation error.

Search and “Ask about document” use **currently cached pages**. A prepared page can later be evicted; visit it again to make its text available. This update does not create a permanent full-book search index. Preparation starts again when a large document is reopened, prioritizing the saved reading page.

The PDF byte buffers, embedded assets, PDF.js internals, and visible canvases also use memory. The cache budget is not a total RAM limit. Very complex PDFs can still be slow or fail on a machine with insufficient memory. Initial file reading and saving must finish before the reading view opens. DOCX and TXT remain limited to 30 MiB; they still use their existing import path. OCR for scanned pages is not included.

## Validation

- Automated tests cover extraction priorities, stable positions after cache eviction, bounded transfers, cancellation, narration, and the previous text/margin fixes.
- Browser tests import a real 1,200-page PDF, jump to page 1,100, narrate into page 1,101, check all four layouts, preserve narration while scrolling, reopen saved positions, and import a PDF larger than 30 MiB.
- The production frontend is type-checked and the Windows x64 executable is cross-compiled. Browser speech and desktop IPC tests use substitutes; the resulting executable has not been run on Windows in this environment.

To reproduce the large-PDF browser test, install the normal npm dependencies and Playwright Chromium. Generate the test PDFs with `python tests/generate-large-pdfs.py` (requires ReportLab and pypdf), then run `node tests/large-pdf.mjs`. Set `CHROMIUM_PATH` if using a custom Chromium installation.
