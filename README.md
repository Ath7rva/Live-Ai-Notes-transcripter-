# Live AI Notes Transcriber

An Electron desktop app for private interview practice, real-time system-audio
transcription, and context-aware answer rehearsal.

- Continuous Windows system-audio transcription
- Offline Whisper speech recognition with local pause detection
- Manual current-speech submission with `Ctrl+Shift+Enter`
- Natural, resume-aware answers with local and user-configured cloud providers
- Local screenshot vision with Gemma 3 4B
- PDF, DOCX, TXT, and Markdown resume context
- Structured interview-notes and multi-project portfolio retrieval
- Instant saved Q&A matching with semantic aliases
- Separate personal and job-description context
- Encrypted local storage for profile data and API credentials
- Provider fallback, rate-limit cooldowns, cancellation, caching, and streaming

## Setup

Install Ollama for Windows, then pull the multimodal model:

```powershell
ollama pull gemma3:4b
npm install
npm start
```

Ollama serves the model locally at `http://127.0.0.1:11434`.

## Build

```powershell
npm run build:win
```

## Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl+Shift+M` | Start or stop local system-audio transcription |
| `Ctrl+Shift+Enter` | Send the current speech immediately |
| `Ctrl+Shift+A` | Review the captured practice screen |
| `Ctrl+Shift+Q` | Quit |

## Optional cloud providers

1. Create or sign in to a Groq account at https://console.groq.com/.
2. Open https://console.groq.com/keys and create an API key.
3. Open this app's Settings and choose `Groq Fast Cloud`.
4. Paste the key into `GROQ API KEY`.
5. Optionally add an OpenRouter key and model list.
6. Optionally create a Gemini key at https://aistudio.google.com/apikey.
7. Save settings.

Keys are encrypted with Windows protected storage and are never committed to
this repository. Auto mode can route through Groq, OpenRouter, Gemini, and local
Ollama. Audio transcription and screen analysis remain local.

## Notes

- Use audio capture and AI assistance only with permission.
- System audio is captured through Electron loopback on Windows.
- Voice activity detection and Whisper transcription run locally.
- Nearby spoken lines are grouped before answering, so follow-up questions after a short pause stay in one AI request.
- A response is generated only after the grouped speaker pause.
- Answers include a 100+ word full answer followed by a short version.
- Project questions are planned locally and can retrieve several distinct projects.
- Question type detection uses lightweight local rules, so it does not add an extra AI call.
- Resume, interview notes, profile, job, and practice context are encrypted with Windows protected storage.
- Only question-relevant note and resume excerpts are added to local Ollama requests.
- Text answers use private local Ollama by default. Optional cloud modes send the question and selected context to the configured provider.
- Groq, OpenRouter, and Gemini API keys are encrypted with Windows protected storage and are never stored in source files.
- The selected local text model is warmed in the background at startup to reduce first-answer delay.
- The app has no hide, click-through, capture-protection, or opacity concealment features.
- Local generation speed depends on the machine's CPU, GPU, and RAM.
- Conversation history stays in memory for contextual answers.
