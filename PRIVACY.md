# DocuVoice privacy policy

_Last updated: 19 December 2026_

DocuVoice is a desktop application that runs on your Windows PC. **It has no accounts, no analytics, no advertising and no telemetry.** The developers of DocuVoice don't receive any of your data.

## Data stored on your PC
Copies of the documents you import, the file names, bookmarks, reading positions and settings are stored only in `%APPDATA%\app.docuvoice.desktop` on your computer. Removing a document in the app deletes its copy. Uninstalling the app and deleting that folder removes everything.

## Optional features that use the network
These features are **off by default** and are only used when you turn them on:

| Feature | What is sent | To whom |
|---|---|---|
| OpenAI cloud voices | Only the sentences being narrated (never the file), plus your own API key | OpenAI, under OpenAI's own privacy policy and API terms |
| Piper voice download | A request for the selected voice model files | Hugging Face (huggingface.co) |
| Piper setup script | Downloads of Python, the Piper package and the Microsoft Visual C++ runtime | python.org, pypi.org, microsoft.com |
| Ask about document (Ollama) | Document passages and your question | **Only** the Ollama service running on your own PC (127.0.0.1); nothing leaves the computer |

Your OpenAI API key, if you add one, is stored in Windows Credential Manager on your PC.

## Children
DocuVoice doesn't knowingly collect any data from anyone, including children.

## Contact
Questions about this policy: open an issue on the project's GitHub repository.
