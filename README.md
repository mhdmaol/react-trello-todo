# Personal Todo Board

A local-only, single-**Board** personal to-do application built with React, Express, TypeScript, Tailwind CSS, `@dnd-kit`, and MySQL.

## Docs
- [Domain Glossary](./GLOSSARY.md)
- [Product Requirements Document](./docs/PRD.md)
- [Shared REST API Contract](./docs/API-CONTRACT.md)
- [ADR 0001 — Local-only deployment with no authentication](./docs/adr/0001-local-only-no-auth.md)
- [ADR 0002 — Raw SQL with mysql2 instead of an ORM](./docs/adr/0002-raw-sql-mysql2-over-orm.md)

## Prerequisites
- Node.js 20+
- Local MySQL 8+ running on `127.0.0.1:3306`

## Local Setup

1. **Configure MySQL credentials** for the backend:
   Copy `server/.env.example` to `server/.env` and update `DB_USER` / `DB_PASSWORD` if needed:
   ```env
   PORT=3001
   CORS_ORIGIN=http://localhost:5173

   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=personal_todo
   DB_TEST_NAME=personal_todo_test
   ```

2. **Install dependencies**:
   ```powershell
   cd server; npm install
   cd ..\client; npm install
   ```

3. **Initialize & seed the database** (creates `sections` and `tasks` and seeds `Urgent`, `Next Up`, and `Someday` once):
   ```powershell
   cd server; npm run db:init
   ```

## Running Locally

Start the Express API (`http://localhost:3001`) and Vite React app (`http://localhost:5173`, proxying `/api/*` to `:3001`) in two terminals:

```powershell
# Terminal 1 — Backend
cd server; npm run dev

# Terminal 2 — Frontend
cd client; npm run dev
```

Open `http://localhost:5173` in your browser.

## Testing & Building

```powershell
# Backend (requires local MySQL running; resets personal_todo_test automatically)
cd server; npm test
cd server; npm run typecheck; npm run build

# Frontend (runs with HTTP-boundary stubs; no MySQL required)
cd client; npm test
cd client; npm run build
```
