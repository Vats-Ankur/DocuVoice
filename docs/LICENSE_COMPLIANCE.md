# Licence and compliance review

Reviewed for version 0.3.4. This is an engineering review of the project's licence position, not legal advice. For a binding opinion (for example before selling a product based on DocuVoice or registering the name), ask a lawyer who practises software licensing where you live.

## DocuVoice's own licence

| Goal | How it is met |
|---|---|
| Anyone can use it free of charge, including commercially | Apache License 2.0, sections 2 and 4 |
| Nobody can pass the original work off as their own | Section 4 requires redistributors to keep the copyright notices and the `NOTICE` file and to mark the files they changed. Section 6 gives no right to the name or logo; `TRADEMARKS.md` says how they may be used. |
| The author is not liable | Section 7 (no warranty, "AS IS") and section 8 (no liability for damages), to the extent the law allows |
| Protection against patent claims | Section 3: contributors grant a patent licence, and anyone who sues over patents in the work loses theirs |
| Contributions come in on the same terms | Section 5, restated in `CONTRIBUTING.md` |

The licence was changed from MIT to Apache 2.0 in 0.3.4. Both are permissive; Apache 2.0 adds the NOTICE rule, the "state your changes" rule, the patent terms and the explicit trademark exclusion. Versions up to 0.3.3 stay under MIT, which cannot be withdrawn.

### What a licence cannot do

- It cannot stop someone from filing a lawsuit. It gives a strong defence: the user accepted the software with no warranty and no liability.
- A disclaimer does not cover everything everywhere. Some countries do not allow liability to be excluded for deliberate harm, gross negligence or injury.
- "DocuVoice" is an unregistered name. The policy in `TRADEMARKS.md` sets expectations; registering the trademark would give stronger rights.
- It does not cover what users do with the app. Users are responsible for having the right to open and listen to their documents.

## Third-party software

`scripts/generate-notices.py` reads the npm and Cargo lock data, lists every shipped component in `THIRD_PARTY_NOTICES.md`, and collects the full licence texts in `public/licenses/THIRD_PARTY_LICENSES.txt`. The build fails if these files are out of date or if a dependency is available only under a copyleft licence.

Result for 0.3.4: 342 components.

| Licence family | Where | Obligation | Status |
|---|---|---|---|
| MIT, ISC, BSD, Zlib, 0BSD, Unlicense | Most JavaScript packages and Rust crates | Keep the copyright and licence text | Texts shipped in the app |
| Apache-2.0 | pdf.js, DOMPurify (chosen option), many crates | Keep licence and any NOTICE | Texts shipped in the app |
| Unicode-3.0 | ICU crates | Keep the notice | Shipped |
| CDLA-Permissive-2.0 | `webpki-roots` (certificate list) | Keep the notice | Shipped |
| MPL-2.0 | `cssparser`, `selectors`, `dtoa-short`, `option-ext` | Make the source of those files available; changes to them stay MPL | Used unmodified; source location stated |
| Dual licences with a copyleft option | JSZip (MIT or GPL-3.0), DOMPurify (Apache-2.0 or MPL-2.0) | Pick one | The permissive option is used and stated |
| Fonts and data | Liberation fonts (OFL-1.1), Foxit fonts, Adobe CMaps, OpenJPEG, JBIG2, qcms, QuickJS, CMUdict | Keep the licence text | Shipped |

No component is available only under GPL, LGPL or AGPL.

## Things that are deliberately not bundled

| Item | Licence | Why it is not a problem |
|---|---|---|
| Piper engine (`piper-tts`) | GPL-3.0 | Not in the repository or installers. The user installs it with a setup script; DocuVoice runs it as a separate program. **Do not bundle Piper into the installer**: that would bring GPL obligations. |
| Piper voice models | Varies; some forbid commercial use | Downloaded by the user; the model card is saved next to each voice |
| Ollama and its models | Their own | Installed by the user |
| OpenAI speech | OpenAI terms | Optional, user's own key, consent required in the app |
| WebView2 Runtime, Windows voices | Microsoft terms | The installer downloads Microsoft's own bootstrapper |
| IBM Docling | MIT, with models under their own terms | Not used. See below. |

## Why Docling was not added

Docling is a Python library that uses layout-analysis models. Adding it would mean shipping or downloading Python, PyTorch and several model files (gigabytes), a slow first start, and a second process to secure. DocuVoice stays a small offline app instead, and the built-in PDF filter was improved to skip running headers, footers, page numbers and reference lists. Docling could still be offered later as an optional add-on, installed the same way as Piper.

## Checklist for each release

- [ ] `python scripts/generate-notices.py --check` passes (the build does this)
- [ ] `LICENSE`, `NOTICE`, `THIRD_PARTY_NOTICES.md` are attached to or inside the release
- [ ] No new asset (font, image, sample document, sound) without a known licence
- [ ] No GPL, LGPL, AGPL or non-commercial dependency added
