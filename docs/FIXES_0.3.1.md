# DocuVoice 0.3.1 — PDF navigation and voice selection

## What changed

- Click a PDF bookmark title to jump directly to its page and section. Click the separate arrow to expand or collapse its children.
- Internal links embedded in PDF contents/index pages are now clickable. Named destinations and page references resolve through the same navigation path as bookmarks. Section positions are retained where the PDF provides them, while your zoom stays unchanged.
- Navigation works with Single page, Continuous, Facing and Continuous Facing layouts. Page dimensions are loaded before scrolling to avoid inaccurate positions in mixed-size documents.
- A voice dropdown and **Sample** button are available in the playback bar for the selected provider. Choose the provider in Voice settings.
- Voice settings includes an editable preview line, **Use sample line**, and **Use current sentence**. The default sample is identical between voices for comparison.

A printed contents page with no embedded links cannot be clicked to navigate. This update does not infer missing links or add OCR. External PDF URLs and remote document actions are not opened.

## Download offline narration voices

DocuVoice supports compatible Piper voices:

- Listen: https://rhasspy.github.io/piper-samples/
- Download: https://huggingface.co/rhasspy/piper-voices
- Official instructions: https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/VOICES.md

First run `scripts\setup-piper.cmd` with Python 3.11 or 3.12 installed. Then open **Voice settings → Piper → Open voices folder**. Copy both the `.onnx` model and matching `.onnx.json` configuration into that folder. Keep the matching filenames. Select **Refresh voices**, choose a voice, and preview it.

Example pair: `en_US-lessac-medium.onnx` and `en_US-lessac-medium.onnx.json`. Read each model's MODEL_CARD/license before use. Other ONNX models or recorded audio files are not interchangeable with Piper models. Multi-speaker models currently use their default speaker.

Windows voices come from Windows installed speech voices. OpenAI voices require an API key and session consent; they are cloud voices, not downloadable offline model packs. Cloud samples use the API too.

See READER_AND_VOICES.md for full setup and UPGRADE_0.3.0.md for the existing local Ollama assistant.

## Install and verification

Extract the entire Windows ZIP and keep DocuVoice.exe with WebView2Loader.dll. Run DocuVoice.exe; Microsoft Edge WebView2 Runtime is required. Existing app data uses the same application identifier.

This is an unsigned development build. Frontend tests and a Windows cross-build do not verify native Windows startup or audible playback. The original reported PDF was not supplied; navigation checks use a fixture with actual outline and contents links, mixed page sizes and section coordinates.
