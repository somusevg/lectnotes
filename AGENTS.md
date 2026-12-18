# LectNotes engineering guide

## Product boundaries

LectNotes is a classroom lecture summarizer and revision tool. The core journey is: authenticated user → audio or pasted transcript → transcription (audio only) → structured study pack → private saved lecture → summary / flashcards / quiz / transcript.

## Architecture decisions

- Keep this a pure MERN application. Do not add a Python service.
- `client/` is a React + Vite application. `server/` is an Express + Mongoose API.
- Production is a single Render web service: Express serves `client/dist` and `/api/*`.
- Gemini API credentials and requests are backend-only. Never add secrets to Vite variables or browser code.
- MongoDB is the source of truth for accounts and lecture materials. Audio buffers are transient and are not persisted.
- All lecture reads, updates and deletes must include the authenticated `user` filter.
- Never log full transcripts, passwords, session tokens, API keys, or raw audio.

## Code conventions

- Use ES modules and async route handlers wrapped with `asyncHandler`.
- Validate all request bodies with Zod before database writes or AI calls.
- Use `HttpError` for intentional API errors. Preserve useful provider error codes without exposing secrets.
- Keep AI prompts in `server/src/services/`; normalize model output before persisting it.
- Keep components accessible: semantic headings, labels, keyboard-operable buttons, visible focus states, and reduced-motion support.
- Keep user-facing errors actionable and never report an AI operation as successful before its API call completes.

## Required checks before merging

1. `npm test`
2. `npm run build`
3. Verify authentication cookies in development and production.
4. Verify upload file-size and MIME/extension rejections.
5. Verify one successful audio and one pasted-text workflow with a live Gemini key.
6. Verify user A cannot retrieve user B's lecture by guessing an ID.
7. Verify `/api/health`, static asset serving, `robots.txt`, `sitemap.xml`, `llms.txt`, and `llms-full.txt` on the deployed host. Confirm AI reference files return `text/plain` and production canonical/sitemap URLs do not point to localhost.
8. Confirm the authenticated lecture progress endpoint returns stage counts without the transcript, and the client opens completed results as soon as the job reports `ready`.

## Team review responsibilities

- Lead engineer: architecture, API contracts, data ownership and release gate.
- Full-stack engineer: client/server implementation and API integration.
- UI engineer: responsive design, states, accessibility and visual consistency.
- QA engineer: happy paths, error cases, regression checks and deployment smoke tests.

A review discussion does not replace executable tests. Record unverified items clearly in the handoff.
