# Contributing to DocuVoice

Thanks for helping. Bug reports, ideas and pull requests are all welcome.

## Reporting a bug

Open an issue and include:

- the DocuVoice version (shown on the start-up screen) and your Windows version
- what you did, what you expected, and what happened
- a sample file if a document triggers the problem (remove anything private first)

**Security problems:** don't open a public issue. Follow [SECURITY.md](SECURITY.md).

## Making a change

1. Set up the tools as described in the README under *Build from source*.
2. Create a branch from `master`.
3. Keep the change focused, and add or update a test in `tests/` when you change behaviour.
4. Before opening a pull request, run:

   ```powershell
   npm.cmd test
   npm.cmd run build
   ```

   If your PC allows it, also run `cargo test --locked --manifest-path src-tauri/Cargo.toml`. The same checks run automatically on every pull request.
5. Describe what the change does and why.

## Ground rules

- Treat every document as untrusted input. Don't add code that runs document content, follows external links, or opens saved files automatically.
- New native commands must validate all of their inputs and must not accept file paths or URLs from the interface.
- No telemetry, analytics or network calls without an explicit, off-by-default user setting.
- New dependencies need an OSI-approved licence and a reason.

By contributing, you agree that your contribution is licensed under the project's [Apache License 2.0](LICENSE) (section 5 of the licence: contributions are under the same terms, with no extra conditions). Only submit work that you wrote or have the right to submit, and do not add code or assets under GPL, LGPL, AGPL or non-commercial licences. If you add or update a dependency, run `python scripts/generate-notices.py` and commit the result.
