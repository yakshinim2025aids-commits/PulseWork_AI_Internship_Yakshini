# PulseWorks AI - Secure Enterprise Workspace

Day 1 deliverables: repo setup, `.env.example`, dynamic system banner,
responsive dashboard shell (Navbar, Sidebar, Task Cards) and a Zod-validated
task creation form.

## Run
```bash
npm install
cp .env.example .env
npm run dev
```

## Structure
```
src/
  config/env.js            typed access to VITE_* variables
  schemas/task.js          Zod schema + helpers
  components/
    SystemBanner.jsx       live status banner (env, version, API ping, clock)
    Navbar.jsx  Sidebar.jsx  TaskCard.jsx  TaskForm.jsx
  App.jsx  main.jsx  styles.css
```

## Git
```bash
git init && git add . && git commit -m "feat: day 1 workspace shell"
```
