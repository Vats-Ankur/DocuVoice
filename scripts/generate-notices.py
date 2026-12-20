#!/usr/bin/env python3
"""Regenerate the third-party licence inventory for DocuVoice.

Writes:
  THIRD_PARTY_NOTICES.md                       name, version and licence of every dependency
  public/licenses/THIRD_PARTY_LICENSES.txt     the full licence texts, shipped inside the app

Run from the repository root after `npm ci`, with Node and Cargo on PATH:
  python scripts/generate-notices.py
Use --check to fail when the committed files are out of date (no files are written).
"""
from __future__ import annotations

import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LICENSE_FILE = re.compile(r"^(licen[cs]e|copying|notice|unlicense|copyright)", re.I)
# Licences that would oblige DocuVoice itself to be released under the same terms.
COPYLEFT = re.compile(r"\b(A?GPL|LGPL|SSPL|EUPL|CC-BY-(?:NC|SA)|OSL|CPAL)", re.I)
PERMISSIVE_CHOICE = re.compile(r"\b(MIT|Apache-2\.0|BSD|ISC|Zlib|0BSD|Unlicense|CC0)", re.I)


def run(cmd: list[str]) -> str:
    exe = shutil.which(cmd[0]) or shutil.which(cmd[0] + ".cmd") or cmd[0]
    return subprocess.run([exe, *cmd[1:]], cwd=ROOT, check=True, capture_output=True, text=True, encoding="utf-8").stdout


def licence_texts(folder: Path) -> list[tuple[str, str]]:
    found = []
    if folder.is_dir():
        for entry in sorted(folder.iterdir()):
            if entry.is_file() and LICENSE_FILE.match(entry.name) and entry.stat().st_size < 200_000:
                text = entry.read_text(encoding="utf-8", errors="replace").replace("\r\n", "\n").strip()
                if text:
                    found.append((entry.name, text))
    return found


def npm_packages() -> list[dict]:
    packages = {}
    for line in run(["npm", "ls", "--omit=dev", "--all", "--parseable"]).splitlines()[1:]:
        folder = Path(line.strip())
        manifest = folder / "package.json"
        if not manifest.is_file():
            continue
        data = json.loads(manifest.read_text(encoding="utf-8"))
        licence = data.get("license") or data.get("licenses") or "UNKNOWN"
        if not isinstance(licence, str):
            licence = " OR ".join(item.get("type", "UNKNOWN") for item in (licence if isinstance(licence, list) else [licence]))
        packages[(data["name"], data["version"])] = {
            "kind": "npm", "name": data["name"], "version": data["version"], "licence": licence,
            "texts": licence_texts(folder),
        }
    return [packages[key] for key in sorted(packages)]


def rust_packages() -> list[dict]:
    meta = json.loads(run(["cargo", "metadata", "--format-version", "1", "--locked", "--manifest-path",
                           "src-tauri/Cargo.toml", "--filter-platform", "x86_64-pc-windows-msvc"]))
    # Only crates reachable from the app for the Windows target.
    wanted = {node["id"] for node in meta["resolve"]["nodes"]}
    result = []
    for package in meta["packages"]:
        if package["id"] not in wanted or package["name"] == "docuvoice":
            continue
        result.append({
            "kind": "Rust", "name": package["name"], "version": package["version"],
            "licence": (package.get("license") or "see licence file").replace("/", " OR "),
            "texts": licence_texts(Path(package["manifest_path"]).parent),
        })
    return sorted(result, key=lambda p: (p["name"].lower(), p["version"]))


def bundled_assets() -> list[dict]:
    assets = []
    for label, folder in (("pdf.js character maps (Adobe)", "public/pdfjs/cmaps"),
                          ("pdf.js standard fonts (Foxit, Liberation)", "public/pdfjs/standard_fonts"),
                          ("pdf.js image decoders (OpenJPEG, JBIG2, qcms, QuickJS)", "public/pdfjs/wasm")):
        assets.append({"kind": "Asset", "name": label, "version": "bundled with pdfjs-dist",
                       "licence": "see licence text", "texts": licence_texts(ROOT / folder)})
    cmudict = ROOT / "licenses" / "CMUdict.txt"
    assets.append({"kind": "Asset", "name": "CMUdict word list (Carnegie Mellon University)", "version": "rev 74790861",
                   "licence": "BSD-2-Clause", "texts": [("CMUdict.txt", cmudict.read_text(encoding="utf-8").replace("\r\n", "\n").strip())]})
    return assets


STATIC_SECTIONS = """
## Licence choices

Where a component offers a choice of licences, DocuVoice uses it under the permissive option: for example DOMPurify under Apache-2.0 (not MPL-2.0) and JSZip under MIT (not GPL-3.0).

A few Rust crates used by the web view (`cssparser`, `selectors`, `dtoa-short`, `option-ext`) are under MPL-2.0. They are used unmodified; their source is available from https://crates.io at the versions listed above.

## Not included in DocuVoice

These are separate products that DocuVoice can work with. They are not part of this repository or of the installers, and each has its own terms.

- **Piper text-to-speech.** The optional setup script installs `piper-tts` from the Python Package Index into a private environment on the user's PC. Piper is licensed under GPL-3.0. DocuVoice runs it as a separate program and does not contain or link to its code.
- **Piper voice models.** Downloaded by the user from Hugging Face. Each model has its own licence, shown in its model card; some do not allow commercial use.
- **Ollama and its models.** Installed separately by the user.
- **OpenAI speech.** An optional online service used with the user's own API key, under OpenAI's terms.
- **Microsoft Edge WebView2 Runtime and Windows speech voices.** Microsoft components, licensed by Microsoft. The installer downloads the WebView2 bootstrapper from Microsoft when the runtime is missing.

## Build tools

Development and build tools (TypeScript, Vite, Vitest, Playwright, the Tauri CLI, NSIS and others) are used to build and test DocuVoice. They are not part of the application. Their versions are recorded in `package-lock.json`.

## Bundled English narration lexicon

Derived from Carnegie Mellon University CMUdict, revision 74790861f652b15e4ac49015a90074ad62a27690. Copyright (C) 1993-2015 Carnegie Mellon University. See licenses/CMUdict.txt for the complete licence. Source: https://github.com/cmusphinx/cmudict. The generated word list excludes pronunciations; known spelled initialisms are recorded separately.
"""


def main() -> int:
    check = "--check" in sys.argv
    packages = npm_packages() + rust_packages() + bundled_assets()

    problems = [p for p in packages if COPYLEFT.search(p["licence"]) and not PERMISSIVE_CHOICE.search(p["licence"])]
    unknown = [p for p in packages if p["licence"] in ("UNKNOWN", "see licence file") and not p["texts"]]
    for p in problems:
        print(f"COPYLEFT-ONLY: {p['kind']} {p['name']} {p['version']}: {p['licence']}", file=sys.stderr)
    for p in unknown:
        print(f"NO LICENCE FOUND: {p['kind']} {p['name']} {p['version']}", file=sys.stderr)

    notices = ["# Third-party notices", "",
               "DocuVoice is built on open-source software. This file lists every component that is compiled into or shipped with the application, with its licence. The full licence texts are in [public/licenses/THIRD_PARTY_LICENSES.txt](public/licenses/THIRD_PARTY_LICENSES.txt), which is also included in the app (Settings → About and licences).",
               "", "Generated by `scripts/generate-notices.py`; do not edit the lists by hand.", ""]
    for kind, title in (("npm", "JavaScript packages"), ("Rust", "Rust crates"), ("Asset", "Bundled data and fonts")):
        rows = [p for p in packages if p["kind"] == kind]
        notices += [f"## {title} ({len(rows)})", ""]
        notices += [f"- {p['name']} {p['version']}: {p['licence']}" for p in rows]
        notices.append("")
    notices_text = "\n".join(notices) + STATIC_SECTIONS.lstrip("\n")

    # Identical licence texts are printed once, with every component that uses them.
    groups: dict[str, dict] = {}
    missing = []
    for p in packages:
        label = f"{p['name']} {p['version']} ({p['licence']})"
        if not p["texts"]:
            missing.append(label)
        for _, text in p["texts"]:
            key = hashlib.sha256(re.sub(r"\s+", " ", text).encode()).hexdigest()
            groups.setdefault(key, {"text": text, "users": []})["users"].append(label)
    rule = "=" * 78
    out = ["DocuVoice third-party licences", "",
           "DocuVoice itself is licensed under the Apache License, Version 2.0.",
           "The components below are included under their own licences.",
           "See THIRD_PARTY_NOTICES.md in the source repository for the summary list.", ""]
    for group in sorted(groups.values(), key=lambda g: (-len(g["users"]), g["users"][0].lower())):
        out += [rule, "Applies to:"] + [f"  - {user}" for user in sorted(set(group["users"]), key=str.lower)] + [rule, "", group["text"], ""]
    if missing:
        out += [rule, "Components whose package contains no separate licence file.",
                "They are used under the licence identifier stated by their authors:", rule, ""]
        out += [f"  - {label}" for label in missing] + [""]
    licences_text = "\n".join(out)

    targets = {ROOT / "THIRD_PARTY_NOTICES.md": notices_text,
               ROOT / "public" / "licenses" / "THIRD_PARTY_LICENSES.txt": licences_text}
    stale = False
    for path, text in targets.items():
        if check:
            if not path.is_file() or path.read_text(encoding="utf-8") != text:
                print(f"OUT OF DATE: {path.relative_to(ROOT)}", file=sys.stderr)
                stale = True
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(text, encoding="utf-8", newline="\n")
            print(f"wrote {path.relative_to(ROOT)} ({len(text) // 1024} KB)")
    print(f"{len(packages)} components, {len(groups)} distinct licence texts, {len(missing)} without a licence file")
    return 1 if problems or unknown or stale else 0


if __name__ == "__main__":
    sys.exit(main())
