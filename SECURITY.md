# Security policy

## Supported versions

Only the latest release published on this repository's **Releases** page (and the Microsoft Store listing, if any) receives security fixes.

## Reporting a vulnerability

Please **do not open a public issue** for security problems.
Use GitHub's private reporting instead: **Security → Report a vulnerability** on this repository.

Please include the DocuVoice version, your Windows version, the steps to reproduce, and a sample file if the problem is triggered by a document. Strip any personal content from the sample first.
You can expect an acknowledgement within 7 days. We'll keep you updated until a fix is released, and we'll credit you in the release notes unless you'd rather stay anonymous.

## Verifying a download

Each release lists SHA-256 checksums in `SHA256SUMS.txt` and carries a GitHub build-provenance attestation:

```powershell
Get-FileHash .\DocuVoice_x64-setup.exe -Algorithm SHA256
Get-AuthenticodeSignature .\DocuVoice_x64-setup.exe
gh attestation verify .\DocuVoice_x64-setup.exe --repo Vats-Ankur/DocuVoice
```

The design notes and the latest review are in [docs/SECURITY.md](docs/SECURITY.md) and [docs/SECURITY_REVIEW_ASVS.md](docs/SECURITY_REVIEW_ASVS.md).
