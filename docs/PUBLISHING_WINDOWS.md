# Signing and publishing DocuVoice (GitHub + Microsoft Store), at no cost

## 0. Why Windows blocks DocuVoice.exe today

On this PC, **Smart App Control is on and enforced** (`VerifiedAndReputablePolicyState = 1`), and `DocuVoice.exe` is **not signed**.
Smart App Control blocks unsigned programs that have no reputation, and unlike SmartScreen it offers **no "Run anyway" button**. Every Windows 11 user who has Smart App Control on would see the same block.

What fixes it for everyone is a **code signature from a certificate authority that Windows trusts**. A self-signed certificate does not help other people.

## 1. The important clarification: a Microsoft developer account is not a certificate

| You get… | From | Cost | Does it sign your .exe for GitHub? |
|---|---|---|---|
| Microsoft Store **individual** developer account | Partner Center | **Free** (fee waived since Sept 2025; ID + selfie check) | **No.** It lets you list apps in the Store. |
| Store-signed **MSIX** package | Microsoft re-signs it on certification | Free | Only the copy installed **from the Store** |
| **SignPath Foundation** certificate for open-source projects | signpath.org | **Free** | **Yes.** It signs releases built by GitHub Actions. |
| Azure **Artifact Signing** (formerly Trusted Signing) | Azure | Paid monthly subscription; check eligibility for individuals in your country | Yes |
| Commercial OV certificate (Sectigo, SSL.com, …) | Certificate authority | Roughly US$200–400 a year | Yes |

### If you want your own name on the certificate

SignPath Foundation signs with *its* name. A certificate that shows **your** name means a certificate authority has checked your identity, and none of them does that free for downloads outside the Store.

| Route | Name Windows shows | Cost | Notes |
|---|---|---|---|
| **Microsoft Store (MSIX)** | Your Store publisher name | Free | Microsoft signs the package. Covers Store installs only, not the GitHub download. |
| **Azure Artifact Signing**, individual | Your legal name | About US$9.99 a month | Individuals in the **USA and Canada only** (checked December 2026). Needs a paid Azure subscription and a government ID check. Trusted by Smart App Control. Works from GitHub Actions. |
| **Certum Open Source Code Signing** | "Open Source Developer, *Your Name*" | Low yearly fee | Available worldwide; ID check; not for commercially sold software. Use the cloud (SimplySign) version for CI. |
| **Individual-validated certificate** (SSL.com, Sectigo, …) | Your legal name | Roughly US$200–400 a year | Key lives on a hardware token or the CA's cloud signing service. |

A new certificate in your name starts with no SmartScreen reputation, so some users see a warning for the first downloads.

**Chosen route (December 2026):** **SignPath Foundation** signs the GitHub releases, for free and from any country. Windows shows "SignPath Foundation" as the verified publisher; the installer, the file details, *Installed apps* and the app show **Ankur Vats** as the publisher (`bundle.publisher` in `tauri.conf.json`). The Microsoft Store listing points to that same signed installer. Azure Artifact Signing was dropped because individuals must live in the USA or Canada.

## 2. Step-by-step

### Step A: Put DocuVoice on GitHub (you)
1. Create a **public** repository (for example `DocuVoice`). The MIT licence is already in `LICENSE`.
2. Turn on **2-factor authentication** on your GitHub account.
3. Push the contents of `Source/` (not `node_modules`, `target`, or the old unsigned `Windows/` binaries).
4. In the repository settings, go to **Security → Private vulnerability reporting → Enable** (`SECURITY.md` points people there).
5. Tag the first release: `git tag v0.3.3 && git push origin v0.3.3`.
   The workflow builds, tests, audits, and creates a **draft** release with `SHA256SUMS.txt` and a provenance attestation. It's unsigned until Step B is done.

### Step B: Sign with SignPath Foundation (you; free; review takes up to a few weeks)

SignPath Foundation's conditions ([signpath.org/terms](https://signpath.org/terms)): an OSI licence (Apache-2.0: yes), the software is already released, two-factor sign-in on GitHub and SignPath, a *Code signing policy* section on the project page (the README has it), a privacy policy ([PRIVACY.md](../PRIVACY.md), with optional cloud features off by default), and a manual approval for every release. The build workflow is already wired for it and skips signing until the variable in step 3 exists.

On a tag the workflow asks SignPath to sign twice, and you approve each request in SignPath (you get an email): **`app`** (`docuvoice.exe`) and then **`installer`** (the NSIS installer, built around the signed program). It waits up to an hour for each approval and fails if either signature isn't valid.

1. **Apply** at [signpath.org/apply](https://signpath.org/apply) with:
   * Project name `DocuVoice`, repository `https://github.com/Vats-Ankur/DocuVoice`, licence Apache-2.0
   * Code signing policy: `https://github.com/Vats-Ankur/DocuVoice#code-signing-policy`
   * Privacy policy: `https://github.com/Vats-Ankur/DocuVoice/blob/master/PRIVACY.md`
   * Build system: GitHub Actions (GitHub-hosted runners); files: `docuvoice.exe` and the NSIS installer
2. **When approved, in SignPath** (app.signpath.io, with two-factor sign-in):
   * Note the project **slug**. If it isn't `DocuVoice`, add a GitHub variable `SIGNPATH_PROJECT_SLUG`.
   * *Trusted build systems*: make sure **GitHub.com** is linked to the project.
   * *Artifact configurations*: create **`app`** and **`installer`** from [`.signpath/artifact-configurations/app.xml`](../.signpath/artifact-configurations/app.xml) and [`installer.xml`](../.signpath/artifact-configurations/installer.xml). They accept only files whose product name is *DocuVoice* and whose version matches the release.
   * *Signing policies*: the release policy is usually **`release-signing`** (otherwise add a GitHub variable `SIGNPATH_POLICY_SLUG`). Make yourself **approver**, and the user whose API token the build uses a **submitter**.
   * Create an **API token** (your user or a dedicated CI user) and copy the **organization ID** from *Settings*.
3. **In GitHub** (this repository):
   * *Settings* → *Environments* → `release` → **Add environment secret** `SIGNPATH_API_TOKEN` = the token.
   * *Settings* → *Secrets and variables* → *Actions* → **Variables** → `SIGNPATH_ORGANIZATION_ID` = the organization ID.
4. **Release.** Raise the version (see the checklist below), push a new tag (for example `v0.3.5`), approve both signing requests, then check a download with
   `Get-AuthenticodeSignature .\DocuVoice_0.3.5_x64-setup.exe`: it should show `Valid`. The build fails early if the tag and the version in `tauri.conf.json` differ.

Notes: every signature is timestamped, so signed files stay valid after the certificate expires. SmartScreen reputation for a new release builds up over the first downloads.

### Step C: Microsoft Store (you; free)
1. Go to **https://storedeveloper.microsoft.com** → *Get started for free* → **Individual developer**. Sign in with a **personal** Microsoft account (not a work or school account) and complete the ID + selfie verification on your phone.
2. In Partner Center: *Apps and games → New product → **EXE or MSI app*** → reserve the name **DocuVoice**. If it's taken, choose a variant such as "DocuVoice Reader".
3. Build the Store installer variant (WebView2 is bundled offline, which the Store requires):
   `npx tauri build --config src-tauri/tauri.microsoftstore.conf.json` (or add it as a CI step). It must be signed (Step B).
4. Package page:
   * **Installer URL:** the versioned, permanent GitHub release asset URL (`https://github.com/<you>/DocuVoice/releases/download/v0.3.4/DocuVoice_0.3.4_x64-setup.exe`). Never overwrite a file at an existing URL.
   * **Silent install switch:** `/S` (NSIS).
   * Architecture x64; language en-US.
5. Store listing: description (reuse `longDescription` from `tauri.conf.json`), at least one screenshot (1366×768 or larger), the logo (300×300 from `branding/`), and the **privacy policy URL** (link to `PRIVACY.md` on GitHub). This is mandatory because the app has optional network features.
6. Properties: category *Productivity*; age rating questionnaire (no user-generated content sharing, no purchases).
7. Submit. Certification usually takes 1–3 business days.

*Free alternative for the Store only:* convert the installer to **MSIX** with the Microsoft *MSIX Packaging Tool* and upload it as an "MSIX or PWA app". Microsoft signs it during certification. This only helps Store users, not GitHub downloads.

## 3. Running it on your own PC until then
* **Recommended:** wait for the first signed CI build (Step B). Don't weaken your PC's protection for one app.
* Turning Smart App Control **off** (Windows Security → App & browser control → Smart App Control) lets unsigned apps run. On many Windows 11 builds it **can't be turned back on without resetting Windows**, so this is your decision to make, and not something to ask your users to do.
* **Building the Rust app locally is also blocked** while Smart App Control is on: `cargo` compiles small unsigned helper programs (build scripts) and Windows refuses to run them (`An Application Control policy has blocked this file`, os error 4551). The frontend (`npm test`, `npm run build`, `npm run preview`) works locally; the Windows app itself is built by GitHub Actions.
* A **self-signed** certificate does not satisfy Smart App Control and only works on PCs where you manually trust that certificate. It isn't useful for public distribution.

## 4. Release checklist
- [ ] `npm test`, `npm run build`, `cargo test --locked` and both audits are green in CI
- [ ] Version bumped in `package.json`, `package-lock.json`, `tauri.conf.json`, `Cargo.toml`, `Cargo.lock`
- [ ] Tag pushed; the draft release reviewed; `Get-AuthenticodeSignature` is `Valid` for both .exe files
- [ ] Release published (taken out of draft); Store submission updated with the new installer URL
