# PulseWorks AI - Team Workspace Prototype

A responsive workspace prototype for task tracking, team analytics, workspace
preferences, and a safe external API connection check.

## Run
```bash
npm install
npm run dev
```

## Workspace pages
- **Tasks** — create, search, filter, update, and remove tasks.
- **Analytics** — live status, priority, completion, and assignee summaries derived from the current task list.
- **Settings** — edit workspace preferences for the session and test a public sample API connection.

## External API safety
The Settings connection check makes a user-initiated, read-only HTTPS request to
JSONPlaceholder. It omits credentials, rejects redirects, uses an 8-second
timeout, limits response bodies to 64 KB, checks the content type, and validates
the returned user data with Zod. API data is only displayed for the connection
check; it is not stored or mixed into workspace task data. Do not put private
API keys in `VITE_*` variables, since frontend environment variables are
included in the browser bundle.
