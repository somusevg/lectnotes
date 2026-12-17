# Deployment checklist

## Before pushing

- [ ] Revoke any API key previously pasted into chat or committed to a repo.
- [ ] Create a fresh xAI API key and store it only in Render's secret environment variables.
- [ ] Create a MongoDB Atlas database user with access only to the LectNote database.
- [ ] Configure Atlas network access for the Render service.
- [ ] Confirm `.env` and `.env.*` are ignored by Git.
- [ ] Run `npm install`, `npm test` and `npm run build` on a machine with npm registry access.

## Render

- [ ] Push the project to a GitHub repository you control.
- [ ] Create a Render Blueprint from `render.yaml`, or configure a Node Web Service manually.
- [ ] Build command: `npm install && npm run build`
- [ ] Start command: `npm start`
- [ ] Health check path: `/api/health`
- [ ] Add `MONGODB_URI`, `XAI_API_KEY` and a long random `JWT_SECRET`.
- [ ] Set `NODE_ENV=production`.
- [ ] Deploy and inspect the build and runtime logs.

## Smoke test after deploy

- [ ] `/api/health` returns HTTP 200 with `database: connected`.
- [ ] Landing page and static JS/CSS load without console errors.
- [ ] Register, reload, and confirm the session persists.
- [ ] Sign out and confirm `/app` redirects to sign-in.
- [ ] Process a short permitted audio recording.
- [ ] Process pasted text.
- [ ] Open a saved lecture, revisit it after refresh, and use all study tabs.
- [ ] Rename and delete a test lecture.
- [ ] Confirm unsupported and oversized files are rejected.
- [ ] Confirm no xAI API key appears in browser DevTools or built assets.

## Not verified until deployment

A local build and unit tests cannot prove that your MongoDB cluster, xAI project, account quota, selected models or Render account are configured correctly. Those final integration checks must be run after the secrets are supplied.
