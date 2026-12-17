> **AI provider: Google Gemini.** Set `GEMINI_API_KEY` (optional `GEMINI_MODEL`). xAI references below are outdated.

# LectNote — AI Classroom Lecture Summarizer

LectNote turns a classroom recording or pasted transcript into a private, reusable study pack: a concise summary, key points, important terms, active-recall flashcards and multiple-choice questions.

## What it does

- **Audio to transcript:** sends audio from the Node backend to xAI Speech-to-Text (`grok-voice-transcribe-2.0`).
- **Transcript to study pack:** uses the xAI Responses API with Grok to create structured JSON for summaries, definitions, flashcards and MCQs.
- **Language options:** automatic detection, English and Hindi hints; Marathi is sent in auto-detect mode because it is not listed in xAI's currently documented STT language table. Marathi study-pack output can still be requested, but transcription quality should be checked against a sample recording.
- **Text-only workflow:** paste an existing transcript or notes when you do not want to upload audio.
- **Private library:** create an account, save lectures, revisit them, rename them and delete them.
- **Study view:** switch between summary, key concepts, flashcards, quiz and transcript.
- **Security:** password hashing, HTTP-only cookies, JWT sessions, request validation, upload checks, rate limiting, Helmet headers and per-user data ownership.
- **Search and accessibility basics:** page titles/descriptions, Open Graph metadata, sitemap, robots file, `llms.txt`, semantic labels, keyboard-operable controls and responsive layouts.

> Audio is held in memory during processing and is not saved by this application. The transcript and generated study pack are stored in MongoDB. Audio and transcript content are sent to xAI for the requested AI processing. Upload only material you are allowed to share with that provider.

## Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, React Router, plain CSS, Lucide icons; native React 19 document metadata |
| Backend | Node.js 20+, Express 5, Mongoose, Zod |
| Database | MongoDB / MongoDB Atlas |
| AI | xAI REST API: Speech-to-Text and Grok Responses API |
| Hosting layout | One Render web service: Express serves the built React app and `/api/*` |

This is a **pure MERN application**. There is no Python or separate model microservice.

## Requirements

- Node.js 22.12 or newer within the Node 22 major line (the repository pins the Node 22 engine range)
- npm 10 or newer
- MongoDB connection string (Atlas is easiest for deployment)
- A fresh xAI API key from the xAI console

## React 19 metadata compatibility

The frontend uses React 19 native `<title>`, `<meta>` and `<link>` support for route-level document metadata. It intentionally does not depend on `react-helmet-async`, whose published peer dependency range excludes React 19 and caused npm `ERESOLVE` errors.

## Official xAI API references

- [Speech-to-Text API](https://docs.grok.com/developers/model-capabilities/audio/speech-to-text)
- [Responses API](https://docs.grok.com/developers/rest-api-reference/inference/responses)
- [Structured outputs](https://docs.grok.com/developers/model-capabilities/text/structured-outputs)

The application uses the Responses API with JSON mode and sends `store: false` for study-pack generation. Audio transcription uses the multipart `/v1/stt` endpoint; xAI requires the file part to be the final multipart field, which the backend preserves.

## Run locally

1. Copy `.env.example` to `server/.env` (or create a repository-root `.env`). Fill in `MONGODB_URI`, `JWT_SECRET` and `XAI_API_KEY`. The backend loads both locations; prefer `server/.env` for local server-only secrets.
2. Install dependencies from the repository root:

   ```bash
   npm install
   ```

3. Start Express and Vite together:

   ```bash
   npm run dev
   ```

4. Open `http://localhost:5173`.

Vite proxies `/api` requests to `http://localhost:5051` during development. MongoDB must be reachable by the server.

## Environment variables

| Variable | Required | Purpose |
|---|---:|---|
| `MONGODB_URI` | Yes | MongoDB connection URI |
| `JWT_SECRET` | Yes | At least 32 random characters; signs session tokens |
| `XAI_API_KEY` | For AI | xAI API key; read only by the Node backend |
| `XAI_CHAT_MODEL` | No | Defaults to `grok-4.7`; can be changed to a model enabled for your xAI account |
| `XAI_TRANSCRIPTION_MODEL` | No | Defaults to `grok-voice-transcribe-2.0` |
| `MAX_AUDIO_MB` | No | Application upload cap; defaults to 200 MB and can be lowered to 1 MB |
| `XAI_VAD_THRESHOLD` | No | Voice-activity threshold used only when the upload checkbox is enabled; defaults to `0.2` |
| `PORT` | No | Defaults to `5000`; use `5051` locally |
| `NODE_ENV` | No | Use `production` on the hosted service |
| `CLIENT_URL` | No | Frontend origin for development/split hosting |
| `CORS_ORIGINS` | No | Comma-separated additional allowed browser origins |

**Never use a `VITE_` variable for secrets.** Vite variables are bundled into browser code. The xAI key must only exist in the server environment.

## Deploy to Render + MongoDB Atlas

This repo contains `render.yaml` for a single-service deployment.

1. Create a MongoDB Atlas cluster and database user with access only to the LectNote database. Configure Atlas Network Access so the Render service can connect. For a quick first deployment, Atlas can allow `0.0.0.0/0`; tighten this where your hosting and network configuration permit.
2. Create a **new** xAI API key. Revoke any key previously pasted into chat, a public issue, source code or a repository. Keep the replacement secret.
3. Push this project to a GitHub repository you control.
4. In Render, choose **New → Blueprint**, connect the repository and review the `render.yaml` blueprint.
5. Add `MONGODB_URI` and the fresh `XAI_API_KEY` in the Render environment settings. The blueprint generates `JWT_SECRET`; confirm it is present and not manually replaced with a short value.
6. Deploy. Render runs `npm install && npm run build`, then `npm start`.
7. Open `https://<your-service>.onrender.com/api/health`. It should return HTTP 200 and `database: "connected"` once MongoDB is ready.
8. Register a test account. First test pasted text, then a short permitted audio recording. Confirm the resulting lecture can be reopened after refresh.

### Render manual configuration

When configuring the service manually, use:

- Runtime: **Node**
- Build command: `npm install && npm run build`
- Start command: `npm start`
- Health check: `/api/health`
- Environment: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `XAI_API_KEY`
- Optional model and upload settings: `XAI_CHAT_MODEL`, `XAI_TRANSCRIPTION_MODEL`, `MAX_AUDIO_MB`, `XAI_VAD_THRESHOLD`

The server binds to `0.0.0.0` and serves `client/dist` after the Vite production build.

## API overview

Private lecture endpoints require the HTTP-only session cookie set by the authentication routes.

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Service and database health |
| `POST` | `/api/auth/register` | Create account |
| `POST` | `/api/auth/login` | Sign in |
| `POST` | `/api/auth/logout` | Clear session |
| `GET` | `/api/auth/me` | Current account |
| `POST` | `/api/lectures/process` | Upload audio, transcribe, generate study pack and save |
| `POST` | `/api/lectures/from-text` | Generate study pack from pasted transcript |
| `GET` | `/api/lectures` | List the current user's lectures |
| `GET` | `/api/lectures/:id` | Read one lecture |
| `PATCH` | `/api/lectures/:id` | Rename a lecture |
| `DELETE` | `/api/lectures/:id` | Delete a lecture |

## Audio handling and language notes

- xAI's current Speech-to-Text reference documents `grok-voice-transcribe-2.0`, automatic language detection, English and Hindi among its explicitly listed languages, and a provider maximum file size of 500 MB. The application cap is intentionally 50 MB to limit memory use on a small web instance, even though the provider accepts larger files. `MAX_AUDIO_MB` can be lowered from 50 MB to 1 MB; the browser interface is capped at 50 MB.
- Accepted containers include WAV, MP3, OGG, Opus, FLAC, AAC, MP4, M4A, MKV, WebM, AVI and MOV. The provider detects supported container formats automatically.
- Marathi selection does not send an unsupported language hint; the STT service is asked to auto-detect. Marathi is not present in the currently listed language table, so verify those transcripts carefully. Pasted Marathi text can be processed directly, and the text-generation instruction asks for Marathi output.
- The “Skip non-speech background noise” option uses xAI's voice-activity gate (`vad_threshold`). This is not acoustic denoising and may also skip quiet speech. Leave it off when speech is quiet or distant.
- Upload processing is synchronous with a bounded timeout. Very long lectures may exceed web request time limits; split long recordings into parts. A future scale-up could add a job queue and object storage.

## Quality checks

```bash
npm test
npm run build
```

The backend unit tests cover upload validation, study-pack normalization, quiz normalization and JSON parsing. These tests do not make network calls. Before release, also run the live smoke-test list below with your own xAI key and MongoDB database.

### Release smoke tests

- `/api/health` returns HTTP 200 and `database: connected`.
- Register, sign in, refresh the page, and sign out.
- Paste a lecture transcript and verify summary, key terms, flashcards and quiz.
- Upload a short permitted audio clip and inspect the transcript for recognition errors.
- Reopen a saved lecture after refresh; rename it and delete a test lecture.
- Confirm another account cannot read the first account's lecture.
- Reject unsupported files and files over the configured size cap.
- Confirm the xAI key is absent from browser DevTools, source maps and built assets.
- Check the public landing page, metadata, `robots.txt`, `sitemap.xml` and `llms.txt`.

## Security and operations

- Passwords are hashed with bcrypt.
- Session JWTs are held in `HttpOnly`, `SameSite=Lax` cookies; cookies are `Secure` in production.
- Lecture reads, renames and deletes are scoped to the authenticated user.
- AI secrets stay on the server. Provider error responses are reduced to actionable messages.
- Helmet, rate limiting, Zod validation, file extension/MIME checks and upload limits are enabled.
- Set a unique `JWT_SECRET`, rotate exposed keys immediately, and avoid logging transcripts or credentials.

## Known limitations

- xAI model availability, pricing, quotas, supported languages and endpoint behavior are controlled by the xAI account and may change. Confirm your account's model access before a production rollout.
- The app relies on model-generated study material. Review definitions and answers before using them as authoritative exam notes.
- A successful source build and unit-test run do not prove your live xAI key, MongoDB network rules or Render deployment are correct.
- Free hosting plans may sleep while idle; the first request after inactivity may be slow.
- This project is a production-oriented starter, not a guarantee of 100% uptime or AI accuracy.

## License

MIT — see `LICENSE`.
