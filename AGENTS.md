# AGENTS.md

## Where to work
- The repo root has no app scripts; the real project is `skillbridge-secure/`. Run npm commands there.
- `skillbridge-secure/server/` is a separate npm package with its own deps. Ignore the root `package.json` (only stray `bootstrap`/`react-router-dom`, no scripts).

## Setup
- Requires Node >= 18 and MySQL 8. Install both packages: `npm install` in `skillbridge-secure/`, then `cd server && npm install`.
- Import `skillbridge-secure/database/skillbridge.sql` before first run. The server also runs `ensureSchema()` at startup to add `users.profile_photo_public`, `timetable_entries`, `reminders`, `revoked_tokens`, and `rate_limit_hits`; keep schema changes in sync in `server/config/initSchema.js` and `database/skillbridge.sql`.
- Secrets are in ignored `skillbridge-secure/server/.env` (DB_* and `JWT_SECRET` are required). Optional server settings include `COOKIE_SECURE`, `COOKIE_SAMESITE`, `COOKIE_DOMAIN`, `JWT_COOKIE_EXPIRES_IN`, `CORS_ORIGIN`, and the `*_RATE_LIMIT_MAX` overrides. Frontend `.env` only holds `VITE_API_URL`; leave it unset locally so `src/services/api.js` uses `/api` through Vite's proxy.

## Commands
- `npm run dev` from `skillbridge-secure/` starts client (:3000) and server (:5000) together via `concurrently`; prefer it over two terminals.
- Vite proxies `/api` and `/uploads` to `http://localhost:5000`; backend CORS defaults to `http://localhost:3000` with credentials allowed.
- Checks: `npm run lint` (oxlint) and `npm run build` from `skillbridge-secure/`; `npm test` from `skillbridge-secure/server/` runs the `node:test` API suites. There is no typecheck, format, or CI workflow.
- API tests need an isolated test database and temporary server: set `TEST_API_BASE=http://localhost:<port>`, `TEST_DB_NAME`, and `TEST_EMAIL`/`TEST_PASSWORD` for a seeded test user. The rate-limit suite additionally needs `TEST_ONLY_RATE_LIMITS=1` with low `LOGIN_RATE_LIMIT_MAX`/`ANALYZE_RATE_LIMIT_MAX`. Never point tests at the real database.
- Production: `npm run build` in `skillbridge-secure/`, then `npm start` in `server/`. Client build output is `dist/`.

## Runtime behavior
- All API routes are mounted under `/api` in `server/server.js`. The server exits if MySQL is unreachable, then starts a 30s reminder scheduler that writes to `notifications` and an hourly cleanup scheduler that deletes expired `revoked_tokens` and stale `rate_limit_hits`.
- Auth uses an HttpOnly `sb_access_token` cookie (`Path=/api`, SameSite Lax by default, Secure in production or when configured) plus a readable `sb_csrf` cookie; unsafe methods require `X-CSRF-Token`, bootstrapped via `GET /api/auth/csrf`. Bearer tokens are still accepted for API clients, but login no longer returns a token in JSON and the JWT is not stored in `localStorage`.
- Upload paths are hardcoded to `server/uploads/{profile_photos,resumes,certificates,screenshots}`; similarly named env var keys are unused. Certificates and resumes are private to owner/admin, screenshots are public, and profile photos are private by default unless `users.profile_photo_public` is explicitly set to `1`. Legacy `/uploads/:category/:filename` URLs redirect to enforced `/api/uploads/...` routes.
- Rate limits are MySQL-backed in `rate_limit_hits` with hashed keys and scopes for global, register, login, auth, analyze, and uploads traffic.
- `server/config/email.js` loads `nodemailer` lazily; no dependency is declared because email helpers are unused at runtime. Install `nodemailer` only if email features are enabled.
- oxlint treats `react/rules-of-hooks` as error and `react/only-export-components` as warn (`.oxlintrc.json`).
