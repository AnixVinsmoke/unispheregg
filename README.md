# JIS Campus — Student Community for JIS University, Agarpara

An independent student community platform for **JIS University, 81 Nilgunj Road, Agarpara, Kolkata 700109**, built with React 19, TypeScript, Vite, Tailwind CSS v4, Express 5, and SQLite (`better-sqlite3`).

## Quick Start

```bash
npm install
npm run build
npm start
```

The server listens on `http://localhost:3000` by default and serves the production multi-page bundle from `dist/`.

For frontend development with hot reload alongside the Express API:

```bash
npm start
# in a second terminal:
npm run dev:client
```

## Running Automated Tests

Tests run in complete isolation against a temporary SQLite database, temporary uploads folder, ephemeral port, and in-memory stub mail transport (never touching `jiscampus.db`, `uploads/`, or `.env`):

```bash
npm test
```

## Configuration (Environment Variables)

Create a `.env` file (never commit `.env`):

- `PORT` — HTTP port (default `3000`)
- `EMAIL_USER` — Gmail address for Nodemailer OTP & password reset delivery
- `EMAIL_PASS` — Gmail App Password
- `ADMIN_EMAIL` — Optional email to promote to `is_admin = 1` on startup (never demotes existing admins)
- `GOOGLE_PLACES_API_KEY` — Optional server-side Google Places API key (New) to display the official Google listing summary alongside first-party student reviews
- `GOOGLE_PLACES_PLACE_ID` — Optional verified Place ID for JIS University, Agarpara (used only with `GOOGLE_PLACES_API_KEY`)
- `DB_PATH` — Optional override path for SQLite database (default `./jiscampus.db`)
- `UPLOADS_DIR` — Optional override directory for member uploads (default `./uploads`)
- `MAIL_MODE` — Set to `stub` for local/isolated testing without sending real emails
- `COOKIE_SECURE` — Set to `1` behind HTTPS in production

## Database Migrations & Rollback

`database.js` applies strictly additive, idempotent migrations on startup while preserving all existing tables, rows, IDs, foreign keys, and WAL mode:

- Columns added if missing: `users.is_admin`, `users.profile_picture`, `posts.image_url`, `posts.post_type`
- Additive tables: `sessions`, `onboarding_grants`, `password_resets`, `event_rsvps`, `saved_posts`, `student_reviews`

**Rollback:** Back up `jiscampus.db` before upgrading. Rolling back to an earlier version requires only restoring the backup or leaving the unused additive tables intact.
