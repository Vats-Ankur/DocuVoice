# DocuVoice — scrolling and PDF margin narration fix

## Install

Close DocuVoice. Extract DocuVoice-Scrolling-Fix.zip into the existing application folder, replacing DocuVoice.exe and copying the included documentation and licenses. Reopen the application and open the book again from Library so PDF narration is rebuilt. No voice download or Piper setup is required. This remains an unsigned Windows x64 0.3.2 development build.

The full source and Windows ZIP packages include this patch plus the previous word recognition, assistant, appearance and voice updates.

## Reading and scrolling

- Selecting a sentence near the bottom of a PDF page brings that passage into view without a competing jump to the page top. Passage following is owned by the PDF text layer; explicit page/section navigation is handled separately.
- Leaving the page-number field without changing its value no longer navigates again and interferes with a passage click.
- Mouse wheel, touchpad scrolling, scrollbar interaction and keyboard page scrolling no longer stop narration. Scrolling to another visible page in Continuous or Continuous Facing mode does not change the spoken sentence.
- Manual scrolling temporarily unchecks **Follow along**, allowing you to browse freely while listening. Check **Follow along** again to return to the narrated passage. Starting a passage resets this temporary suspension; your saved follow preference is retained.
- Explicit page navigation, selecting another passage, Stop and Pause retain their deliberate playback behavior. Scrolling itself does not pause or seek the voice. Ctrl-wheel/pinch zoom no longer explicitly stops playback either.

## Page numbers and running text

The PDF importer now uses page geometry, font size, separation from body text and repetition across pages to identify running matter. Detected page numbers, repeated book/chapter titles at the outer page margins, and footer text sharing an isolated page-number row are omitted from narration. The PDF image stays unchanged.

The filter is conservative: it checks the outermost row within the top/bottom 10% of an unrotated page, requires separation from body text, avoids large chapter headings and recognized note labels, and retains footnotes above a page-number footer. It does not simply discard the bottom lines of every page. Unusual multi-line running matter, rotated pages or ambiguous unique footer text may still need further handling. No OCR is added.

Original text offsets are retained for highlighting. Older saved reading positions and bookmarks are mapped to the corresponding body passage. A position that referred only to skipped margin text moves to the next available body passage, or the final body passage at the end of the book.

## Verification

- 57 JavaScript unit tests passed, including margin detection, body/footnote preservation, cropped coordinates, source offsets and reading-position migration.
- A real three-page PDF regression fixture verified bottom-of-page selection, manual wheel scrolling, resuming Follow along, and automatic narration progression to the next page in all four layouts.
- Additional browser checks covered scrolling across page boundaries during narration, keyboard/scrollbar input, scrolling during voice preparation, and migration of saved version-2 progress and bookmarks.
- Previous PDF bookmark/internal-link, word-repair, narration-flow and assistant-reference workflows passed.
- Production frontend and Windows x64 release builds passed. Browser checks used simulated speech; native Windows audio and hardware touchpad behavior were not exercised here. The user's original PDF was not provided.
