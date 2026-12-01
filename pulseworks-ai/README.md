# PulseWorks AI

A responsive team workspace for task tracking, analytics, workspace preferences,
and safe external API testing. Tasks are stored in MongoDB through the
PulseWorks Express API.

## Run locally

1. Install Node.js and MongoDB, then start MongoDB.
2. Optionally add the backend settings from `.env.example` to `.env`. The API
   defaults to `mongodb://127.0.0.1:27017/pulseworks` in development; preserve
   any existing local frontend settings.
3. Install dependencies and start the API and Vite together:

   ```bash
   npm install
   npm run dev
   ```

The web app runs at `http://127.0.0.1:5173` and proxies `/api` to the Express
server at `http://localhost:4000`. In production, set `MONGODB_URI`. For a
deployed frontend, set `FRONTEND_ORIGINS` to a comma-separated list of exact
allowed origins; do not use `*`.

## API

All responses use `{ "data": ... }` on success and `{ "error": ... }` on
failure. Request bodies are validated against allowlisted fields, unknown
properties are rejected, and JSON request bodies are limited to 16 KB.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | API and MongoDB status |
| GET / POST | `/api/tasks` | List tasks / create a task |
| PATCH / DELETE | `/api/tasks/:id` | Update / delete a task |
| GET / POST | `/api/users` | List users / create a user |
| PATCH / DELETE | `/api/users/:id` | Update / delete a user |

Task fields: `title`, `description`, `assignee`, `priority` (`low`, `medium`,
`high`), `status` (`todo`, `in-progress`, `done`), and `dueDate` (`YYYY-MM-DD`).
User fields: `name`, `email`, `role` (`member`, `admin`), and `active`. Email
addresses are unique and normalized to lowercase.

The API uses Helmet security headers, an explicit CORS origin allowlist, and a
centralized error handler. Do not put database credentials or private keys in
`VITE_*` variables, because those are included in the browser bundle. CORS is
not authentication; add authentication and authorization before exposing
workspace data beyond a trusted development environment.

## Workspace pages

- **Tasks** — create, search, filter, edit, change status, and delete persisted
  tasks.
- **Analytics** — status, priority, completion, and assignee summaries derived
  from the current task list.
- **Settings** — edit workspace preferences for the session and test a public
  sample API connection.

The Settings connection check makes a user-initiated, read-only HTTPS request
to JSONPlaceholder. It omits credentials, rejects redirects, uses an 8-second
timeout, limits response bodies to 64 KB, checks the content type, and validates
the returned user data with Zod. That sample data is not stored or mixed into
workspace task data.
