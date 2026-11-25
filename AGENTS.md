# AGENTS.md

## Where to work
- The repo root has no app scripts; the real project is `skillbridge-secure/`. Run npm commands there.
- `skillbridge-secure/server/` is a separate npm package with its own deps. Ignore the root `package.json` (only stray `bootstrap`/`react-router-dom`, no scripts).

## Setup
- Requires Node >= 18 and MySQL 8. Install both packages: `npm install` in `skillbridge-secure/`, then `cd server && npm install`.
- Import `skillbridge-secure/database/skillbridge.sql` before first run. The server also runs `ensureSchema()` at startup to create `timetable_entries`/`reminders`; keep schema changes in sync in `server/config/initSchema.js`.
- Secrets are in ignored `skillbridge-secure/server/.env` (DB_* and `JWT_SECRET` are required). Frontend `.env` only holds `VITE_API_URL`; leave it unset locally so `src/services/api.js` uses `/api` through Vite's proxy.

## Commands
- `npm run dev` from `skillbridge-secure/` starts client (:3000) and server (:5000) together via `concurrently`; prefer it over two terminals.
- Vite proxies `/api` to `http://localhost:5000`; backend CORS defaults to `http://localhost:3000`.
- `npm run lint` (oxlint) and `npm run build` are the only checks. There are no tests, typecheck, format, or CI workflows.
- Production: `npm run build` in `skillbridge-secure/`, then `npm start` in `server/`. Client build output is `dist/`.

## Runtime gotchas
- All API routes are mounted under `/api` in `server/server.js`. The server exits if MySQL is unreachable, then starts a 30s reminder scheduler that writes to `notifications`.
- Auth is JWT-in-JSON stored in `localStorage`; the client sends `Authorization: Bearer ...`. The README's httpOnly-cookie claim is stale.
- Upload paths are hardcoded to `server/uploads/{profile_photos,resumes,certificates,screenshots}`; similarly named env var keys are unused.
- `server/config/email.js` imports `nodemailer`, but it is not declared in any package.json and is not imported at runtime; add the dependency before using email helpers.
- oxlint treats `react/rules-of-hooks` as error and `react/only-export-components` as warn (`.oxlintrc.json`).
