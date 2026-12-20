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

**Chosen route:** Azure Artifact Signing in the maintainer's own name signs the GitHub releases, and the Microsoft Store listing points to that same signed installer. SignPath Foundation remains the free fallback, with its name on the certificate.

## 2. Step-by-step

### Step A: Put DocuVoice on GitHub (you)
1. Create a **public** repository (for example `DocuVoice`). The MIT licence is already in `LICENSE`.
2. Turn on **2-factor authentication** on your GitHub account.
3. Push the contents of `Source/` (not `node_modules`, `target`, or the old unsigned `Windows/` binaries).
4. In the repository settings, go to **Security → Private vulnerability reporting → Enable** (`SECURITY.md` points people there).
5. Tag the first release: `git tag v0.3.3 && git push origin v0.3.3`.
   The workflow builds, tests, audits, and creates a **draft** release with `SHA256SUMS.txt` and a provenance attestation. It's unsigned until Step B is done.

### Step B: Sign with Azure Artifact Signing, in your own name (you; identity check takes 1–30 business days)

Individuals must be in the **USA or Canada**. Cost is the **Basic** plan (about US$9.99 a month; confirm on the Azure pricing page). The build workflow is already wired for it and skips signing until the variables in step 7 exist.

1. **Azure account.** Sign up at https://azure.microsoft.com with a personal Microsoft account and create a **pay-as-you-go** subscription. The billing account type must be **Individual**, and its legal name and address must match your government ID exactly. That legal name is what Windows will show as the publisher.
2. **Register the provider.** Portal → *Subscriptions* → your subscription → *Resource providers* → `Microsoft.CodeSigning` → **Register**.
3. **Create the signing account.** Portal → search *Artifact Signing Accounts* → **Create**. Pick a resource group, an account name (3–24 letters and digits), a US region such as **East US**, and pricing **Basic**. Note the region's endpoint (East US is `https://eus.codesigning.azure.net/`).
4. **Give yourself the verifier role.** Signing account → *Access control (IAM)* → *Add role assignment* → **Artifact Signing Identity Verifier** → yourself.
5. **Verify your identity.** Signing account → *Identity validations* → choose **Individual** in the dropdown → *New identity* → **Public**. Follow the emailed link: it uses the Microsoft Authenticator app and a scan of a passport, driving licence or ID card. Wait until the status is **Completed**.
6. **Create the certificate profile.** Signing account → *Certificate profiles* → *Create* → **Public Trust** → select your verified identity. Note the profile name.
7. **Let GitHub sign without a password (OIDC).**
   * Portal → *Microsoft Entra ID* → *App registrations* → **New registration** (name it `docuvoice-github-signing`). Note the **Application (client) ID** and **Directory (tenant) ID**.
   * In that app: *Certificates & secrets* → *Federated credentials* → *Add* → **GitHub Actions deploying Azure resources** → organisation `Vats-Ankur`, repository `DocuVoice`, entity type **Environment**, environment name `release`.
   * Signing account → *Access control (IAM)* → *Add role assignment* → **Artifact Signing Certificate Profile Signer** → the app you just registered.
   * GitHub → repository *Settings* → *Environments* → **New environment** `release`. Add yourself as a required reviewer if you want to approve each signed release.
   * GitHub → *Settings* → *Secrets and variables* → *Actions* → **Variables**, add:

     | Variable | Value |
     |---|---|
     | `AZURE_CLIENT_ID` | Application (client) ID |
     | `AZURE_TENANT_ID` | Directory (tenant) ID |
     | `AZURE_SUBSCRIPTION_ID` | Your subscription ID |
     | `AZURE_SIGNING_ENDPOINT` | The endpoint from step 3, with the trailing slash |
     | `AZURE_SIGNING_ACCOUNT` | Signing account name |
     | `AZURE_SIGNING_PROFILE` | Certificate profile name |

     These are identifiers, not passwords. No secret is stored in GitHub.
8. **Release.** Push a new tag (for example `v0.3.4`). The workflow signs **`docuvoice.exe` first, then the installer**, because Smart App Control also checks the installed program, and fails if either signature is not valid. Check a download with:
   `Get-AuthenticodeSignature .\DocuVoice_0.3.4_x64-setup.exe` — it should show `Valid` and your name.

Notes: Azure's certificates are short-lived, so the workflow timestamps every signature; signed files stay valid after the certificate expires. SmartScreen reputation for a new publisher builds up over the first downloads.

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
