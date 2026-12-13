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
allowed origins; do not use `*`. Check `/api/health` to verify the database is
connected. MongoDB Atlas must be running and allow the app machine's IP address
in its Network Access list.

## API

All responses use `{ "data": ... }` on success and `{ "error": ... }` on
failure. Request bodies are validated against allowlisted fields, unknown
properties are rejected, and JSON request bodies are limited to 16 KB.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | API and MongoDB status |
| POST | `/api/auth/register` | Register a member and sign in |
| POST | `/api/auth/login` | Sign in |
| POST | `/api/auth/logout` | Clear the session cookie |
| GET | `/api/auth/me` | Get the signed-in user |
| GET / POST | `/api/tasks` | List tasks / create a task (signed-in users) |
| PATCH | `/api/tasks/:id` | Update a task (signed-in users) |
| DELETE | `/api/tasks/:id` | Delete a task (admins only) |
| POST | `/api/tasks/:id/attachment` | Upload an image, PDF, TXT, DOC, or DOCX attachment |
| POST | `/api/ai/tasks/:id/ask` | Ask a question about an uploaded task document |
| GET / POST | `/api/users` | List / create users (admins only) |
| GET / PATCH / DELETE | `/api/users/:id` | Read / update / remove users (admins only) |
| GET | `/api/chat/contacts` | List active teammates available for direct chat |
| GET | `/api/chat/:userId/messages` | Load the latest 100 messages with a teammate |

Task fields: `title`, `description`, `assignee`, `priority` (`low`, `medium`,
`high`), `status` (`todo`, `in-progress`, `done`), and `dueDate` (`YYYY-MM-DD`).
User fields: `name`, `email`, `role` (`member`, `admin`), and `active`. Public
registration always creates a member; a role cannot be specified during
registration. User-management endpoints require an administrator. Passwords
are hashed and never returned by the API.

Authentication uses a signed JWT in an HttpOnly cookie. The browser sends the
cookie with API requests; JavaScript cannot read the token. Set `JWT_SECRET` to
a long, random secret and optionally set `JWT_EXPIRES_IN`. For production,
configure `FRONTEND_ORIGINS` with the exact frontend origin and serve over
HTTPS. New accounts start as members. To bootstrap an administrator, first
register an account, then promote that account directly in MongoDB, for example:

```javascript
db.users.updateOne(
  { email: "admin@example.com" },
  { $set: { role: "admin" } }
)
```

The API uses Helmet security headers, an explicit CORS origin allowlist, and a
centralized error handler. Do not put database credentials or private keys in
`VITE_*` variables, because those are included in the browser bundle.

## Workspace pages

- **Tasks** — create, search, filter, edit, change status, and delete persisted
  tasks.
- **Analytics** — status, priority, completion, and assignee summaries derived
  from the current task list.
- **Messages** — one-to-one messages delivered in real time over authenticated
  Socket.IO and stored in MongoDB for conversation history.
- **Settings** — edit workspace preferences for the session and test a public
  sample API connection.

In development, Vite proxies API and Socket.IO traffic to the API so the session
cookie stays same-origin. For a separately hosted frontend, set
`VITE_API_BASE_URL` and `VITE_SOCKET_URL` to the API and Socket.IO server URLs,
and allow the frontend origin in `FRONTEND_ORIGINS`.

The Settings connection check makes a user-initiated, read-only HTTPS request
to JSONPlaceholder. It omits credentials, rejects redirects, uses an 8-second
timeout, limits response bodies to 64 KB, checks the content type, and validates
the returned user data with Zod. That sample data is not stored or mixed into
workspace task data.
