# DocuVoice — word recognition and reading assistant update

## Apply the update

Close DocuVoice. Extract DocuVoice-Reading-Fixes.zip into your existing application folder, replacing DocuVoice.exe and copying the included notices and licenses folder. Reopen the app and your book. Existing voices, settings, library entries, progress and bookmarks remain in the application data folder. No Python setup or voice download is required.

This patch includes the earlier narration-flow and appearance fixes. The complete source and Windows packages also contain this update. This remains an unsigned Windows x64 0.3.2 development build, updated September 27, 2026.

## Narration

The new speech-only English word repair recognizes ordinary all-capitals headings and letter-spaced words, including “DEFENDER’S TIP” and spaced variants with a possessive apostrophe. Known initialisms such as API, PDF, CPU and USB retain their spelling behavior.

Before visual line breaks are removed, the app checks whether fragments separated by an end-of-line hyphen form a recognized English word. For example, `activ-` followed by `ity` on the next line becomes “activity.” Genuine compounds such as `fact-check`, including `fact-` followed by `check` on the next line, are sent to the voice as “fact check.” Known ambiguous compounds such as `re-sign` remain separate. Soft discretionary hyphens continue to be removed.

The displayed document, segment IDs and highlight offsets are unchanged. The same speech preparation is used by Windows, Piper, OpenAI, and voice previews. Settings → Repair words for narration can be turned off for intentional spelling, specialized notation or a wrongly repaired word. The narration text preview shows the text the voice will receive.

Word recognition uses a bundled CMUdict-derived English lexicon and works offline. No local LLM or additional downloads are needed for narration. See the included CMUdict license and THIRD_PARTY_NOTICES.md.

## Ask about document

Before asking, choose an **Answer source**:

- **Document only:** instructs the local model to answer only from the supplied passages and admit when information is missing. Requests with no readable context are blocked in this mode.
- **Broader explanation:** asks for natural explanatory prose and examples using the document and the model's general knowledge, with separate “From the document” and “Additional explanation” sections.

The existing context selector chooses the current page or matching passages across the document. This is a bounded excerpt selection, not a claim that the model has read the entire book. There is no live web search. Model knowledge may be incomplete or outdated, and a local model can still fail to follow source restrictions. Check its claims against the document. No mode promises to bypass AI detectors.

The assistant is now a panel beside the reader. Valid supplied-page references such as [Page 2, passage 4] and the context page buttons navigate without closing it or clearing the answer. Unrecognized or unsupplied page numbers are not made clickable. Context buttons identify pages sent to the model, not independently verified evidence. Close the panel explicitly with Close or Escape while focus is inside it. Chat is not saved after closing. On narrower screens, the sidebar is temporarily hidden while the assistant is open; below 760 pixels the assistant sits below the reader.

## Validation and limits

- 49 unit tests passed, including possessive/letter-spaced headings, short words, wrapped hyphens, compounds, initialisms, opt-out and safe reference rendering.
- A real synthetic PDF verified PDF.js extraction, normalized narration requests, multi-line highlighting, both answer-mode request arguments, reference navigation without closing, explicit close and Escape, and layouts from 1920×1080 down to 640×600.
- Previous narration-flow, bookmark/index navigation, voice-picker and appearance checks passed.
- The frontend and Windows x64 release build passed. Browser workflow tests simulated native audio and Ollama replies. Native Windows audible playback and an actual Ollama model response were not available here; the user's original PDF was not provided.

Some PDFs have incorrect character mappings, unconventional reading order or unrecognized technical names. A screenshot cannot recover those mappings; scanned text still needs OCR. This English lexical repair cannot resolve every ambiguous hyphen or intentional spelling, and it does not merge words across PDF page boundaries. Vocal tone still depends on the selected voice model.
