# LectNotes

LectNotes turns lecture audio or pasted notes into a private study pack with a summary, key concepts, flashcards, and a quiz.

## Features

- Google Sign-In with verified-email enforcement.
- Microphone recording that feeds recorded audio into the chunked transcription pipeline after pausing.
- Audio transcription and transcript-based study packs through the Gemini API.
- Server-reported audio-chunk and study-section progress, with lightweight status polling that opens results as soon as the job is ready.
- Lecture-grounded concept-map figures in the summary, plus key ideas, takeaways, and important terms.
- Saved, private lectures with transcript, rename, retry, and delete flows.
- Multilingual speech transcription with automatic language handling and optional language selection.
- Light and dark themes across the public site, sign-in pages, and study workspace; defaults to the system setting and remembers manual changes.
- Zod request validation, HTTP-only JWT sessions, rate limits, Helmet headers, upload validation, and per-user lecture access.

## Architecture

| Part | Technology |
|---|---|
| Client | React 19, Vite, React Router |
| API | Node.js 22, Express 5, Mongoose |
| Database | MongoDB / MongoDB Atlas |
| AI | Gemini API (server-side only) |
| Hosting | Vercel static frontend, Render web service |

The browser sends all API requests and audio uploads directly to Render. `VITE_API_URL` is the public API origin. The Gemini API key, MongoDB URI, and JWT secret are only read by the server.

## Public product references

- [`/llms.txt`](https://lectnotes.vercel.app/llms.txt) is a concise product reference for AI assistants and crawlers.
- [`/llms-full.txt`](https://lectnotes.vercel.app/llms-full.txt) contains the extended product, workflow, language, privacy, and FAQ reference.
- The homepage includes WebApplication structured data and links to both references. The sitemap lists the public homepage; account and lecture routes are excluded from discovery.

These references make product details easier to retrieve, but cannot guarantee search ranking, citations, or inclusion in AI answers.

## Local development

Requirements: Node.js 22.12 or later within Node 22, and npm.

1. Copy `.env.example` to `server/.env` and set `MONGODB_URI`, `JWT_SECRET`, and `GEMINI_API_KEY`. Add `GOOGLE_CLIENT_ID` if you want to use Google Sign-In locally.
2. Install dependencies from the repository root:

   ```bash
   npm ci
   ```

3. Start the API and Vite client together:

   ```bash
   npm run dev
   ```

4. Open `http://localhost:5173`.

The Vite development server proxies `/api` to `http://127.0.0.1:5051`. To enable local Google Sign-In, set `VITE_GOOGLE_CLIENT_ID` in `client/.env.local` to the same web client ID as `GOOGLE_CLIENT_ID`, and add `http://localhost:5173` to the OAuth client's authorized JavaScript origins.

## Environment variables

### Render (backend)

| Variable | Required | Purpose |
|---|---:|---|
| `NODE_ENV` | Yes | Set to `production`. |
| `PORT` | Render-managed | Port the API listens on. |
| `MONGODB_URI` | Yes | MongoDB connection string. |
| `JWT_SECRET` | Yes | Session signing secret, 32 or more characters. |
| `GEMINI_API_KEY` | Yes | Private Gemini API key. |
| `GEMINI_MODEL` | No | Defaults to `gemini-3.5-flash-lite`. |
| `GOOGLE_CLIENT_ID` | Yes | Google Web application client ID for server ID-token verification. |
| `CLIENT_URL` | Yes | Exact HTTPS origin of the production frontend. |
| `CORS_ORIGINS` | No | Comma-separated additional HTTPS frontend origins. |
| `MAX_AUDIO_MB` | No | Upload size cap; defaults to `200`. |
| `DAILY_QUOTA` | No | Lecture jobs per user per UTC day; defaults to `10`. |

### Vercel (frontend)

| Variable | Required | Purpose |
|---|---:|---|
| `VITE_API_URL` | Yes | Exact Render service origin, without `/api`. |
| `VITE_GOOGLE_CLIENT_ID` | Yes | Same public Google Web application client ID used on Render. |

Vite exposes `VITE_` values in browser assets. Use them only for public settings such as the API URL and Google client ID. Never put backend credentials in Vercel.

## Deployment

Follow [DEPLOYMENT.md](DEPLOYMENT.md) for the exact Render Blueprint, Vercel project settings, Google OAuth origins, environment variables, and production checklist.

The repository's Render commands are:

```bash
npm ci && npm run build
npm start
```

Vercel builds the client from the monorepo root:

```bash
npm run build -w client
```

## API overview

Private lecture routes require the `lectnote_session` HTTP-only cookie.

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Service and database health |
| `POST` | `/api/auth/register` | Disabled (410); use verified Google sign-in |
| `POST` | `/api/auth/login` | Disabled (410); use verified Google sign-in |
| `POST` | `/api/auth/google` | Verify Google ID token and sign in/link account |
| `POST` | `/api/auth/logout` | Clear session |
| `GET` | `/api/auth/me` | Current account |
| `POST` | `/api/lectures/process` | Upload audio, transcribe, and create a study pack |
| `POST` | `/api/lectures/from-text` | Create a study pack from pasted notes |
| `GET` | `/api/lectures` | List the signed-in user's lectures |
| `GET` | `/api/lectures/:id` | Read one of the user's lectures |
| `GET` | `/api/lectures/:id/progress` | Read lightweight processing status without re-downloading the transcript |
| `PATCH` | `/api/lectures/:id` | Rename a lecture |
| `DELETE` | `/api/lectures/:id` | Delete a lecture |

## Checks

```bash
npm test
npm run build
```

The automated tests cover study-pack normalization and audio validation. They do not contact MongoDB, Gemini, Google, Render, or Vercel. Verify the real production sign-in, cookie, database, text, and audio flows after configuring the environment variables.

## Security notes

- Google ID tokens are verified on the server against `GOOGLE_CLIENT_ID` and accepted only when `email_verified` is true.
- Password registration and login are disabled. Protected routes also reject legacy password-only accounts until the owner signs in with Google using that same verified email; linking preserves the profile and saved lectures, and removes the old password hash.
- Production cookies use `HttpOnly`, `Secure`, and `SameSite=None` for credentialed cross-site frontend/API requests.
- All lecture operations are scoped to the signed-in user.
- Audio files are held temporarily and deleted after processing. Transcripts and study packs are stored in MongoDB.
- Audio and transcripts are sent to Gemini for the requested processing. Upload only recordings you have permission to share with that provider.

## License

MIT. See [LICENSE](LICENSE).
