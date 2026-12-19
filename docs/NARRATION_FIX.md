# DocuVoice narration flow fix

The newer [word recognition and reading assistant update](READING_FIXES.md) includes this patch and adds dictionary-aware wrapped-word repair and spoken compound-word boundaries.

Close DocuVoice and replace DocuVoice.exe using DocuVoice-Narration-Fix.zip. Reopen the app and open the book again from Library so the updated text segmentation is applied. No voice download or Python setup is required.

## What changed

- Visual PDF line wraps are joined before sentence detection. Speech requests no longer contain visual line-ending whitespace.
- Larger PDF text gaps and font-size changes preserve likely paragraph and heading boundaries. List boundaries and real sentence punctuation remain meaningful.
- The same soft-line handling applies to TXT and Word reading views. Soft hyphens used for wrapping are repaired; explicit compound hyphens remain.
- The next speech clip is prepared while the current clip plays, reducing the delay previously spent generating audio after each sentence. Only one clip is prepared ahead. Pending requests are shared to avoid duplicate synthesis; audio remains in the existing bounded session cache.
- Old sentence/line-based progress and bookmarks are mapped to the updated sentence ranges when the document is opened. PDF text offsets remain unchanged, so highlighting follows the complete sentence across lines.

## Expected behavior and limits

Natural punctuation still produces pauses. The selected Windows, Piper or cloud voice still determines vocal quality; this update improves the text flow and removes avoidable generation gaps. Slow hardware or short clips can still outrun the one-clip buffer. Local Piper still loads its model per synthesis request. PDF page boundaries and the document's extracted reading order remain in use; multi-column pages, headers, tables, footnotes and scanned PDFs can need additional handling.

Cloud mode prepares the next segment only after playback starts and still requires session consent. Stop prevents queued audio from playing; a synthesis request already in progress may finish. No original document is uploaded by this change.

## Validation

33 unit tests passed, including wrapped lines, paragraph/list boundaries, Windows CRLF offsets, soft hyphens, migration and lookahead cancellation/pause. A rendered PDF fixture verified complete sentences, three-line highlighting and saved-progress/bookmark migration. Existing PDF navigation and appearance workflows were also checked. Windows build is cross-compiled; native Windows audible playback and the user's original book were not available in this environment.
