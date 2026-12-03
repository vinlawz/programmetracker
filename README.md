# Tech Tracking System

A tracking system for digital literacy and programming training programmes, with:

- An **admin dashboard** to manage programmes, cohorts, modules, students, attendance, and progress/scores.
- A **student portal** where learners log in and see their own completion %, attendance rate, module
  statuses/scores, and attendance history.

## Stack

| Layer    | Choice                                               |
| -------- | ----------------------------------------------------- |
| Frontend | React + Vite + TypeScript + Tailwind CSS               |
| Backend  | Node.js + Express + TypeScript                         |
| Database | SQLite via Prisma ORM (relational, file-based, no cloud signup required) |
| Auth     | JWT, role-based (`ADMIN` / `STUDENT`)                   |

SQLite + Prisma was chosen so the project runs immediately with zero external accounts, while still
giving real relational integrity (foreign keys prevent orphaned/duplicate records). The schema can be
migrated to Postgres later by changing one line in `server/prisma/schema.prisma` if you need multi-server
hosting.

## Project structure

```
server/   Express API, Prisma schema/migrations, JWT auth, seed script
client/   React admin dashboard + student portal (Vite + Tailwind)
```

## Data model

```
Programme (e.g. "Digital Literacy", "Programming")
  └─ Cohort (e.g. "2026 Intake - Nairobi")
       ├─ Student (enrolled learner, optional login account)
       └─ Session (a scheduled class date, used for attendance)
  └─ Module (curriculum unit within the programme)
       └─ Progress (per student: status, score, completed date)
```

## Getting started

### 1. Backend (`server/`)

```powershell
cd server
npm install
npm run prisma:migrate   # creates prisma/dev.db and applies the schema
npm run db:seed          # creates a sample admin + student + programme
npm run dev              # starts the API on http://localhost:4000
```

Seeded accounts (change these in production):

- Admin: `admin@example.com` / `ChangeMe123!`
- Student: `jane.student@example.com` / `Student123!`

### 2. Frontend (`client/`)

```powershell
cd client
npm install
npm run dev               # starts the app on http://localhost:5173
```

The Vite dev server proxies `/api` requests to `http://localhost:4000`, so run both servers together.

## Testing

```powershell
cd server
npm test           # vitest + supertest against a disposable prisma/test.db (auto-created/removed)

cd client
npm test           # vitest + Testing Library
```

## Deployment

This app is two separate deployables:

- **Client → [Vercel](https://vercel.com)**: a static Vite build.
- **Server → [Vercel](https://vercel.com) + Free Postgres (e.g. [Neon](https://neon.tech) / [Supabase](https://supabase.com)) ($0)**, OR **[Coolify](https://coolify.io) / [Render](https://render.com)** (if you have a VPS/persistent disk for SQLite).

### Server on Vercel + Free Postgres ($0, No VPS Required)

`server/api/index.ts`, `server/vercel.json`, and `server/prisma/schema.postgres.prisma` allow deploying
the Express API on Vercel Serverless Functions backed by any free PostgreSQL database (like Neon or Supabase),
while keeping SQLite for zero-setup local development and tests:

1. Create a free PostgreSQL database (e.g. on Neon or Vercel Storage/Marketplace) and copy its `DATABASE_URL`.
2. Deploy `server/` to Vercel (`vercel --prod` from `server/`) with environment variables:
   - `DATABASE_URL` — your Postgres connection string.
   - `JWT_SECRET` — any long random string.
   - `CORS_ORIGIN` — your Vercel client URL (e.g. `https://programmetracker.vercel.app`).
3. Push the Postgres schema and seed once from `server/`:
   ```powershell
   $env:DATABASE_URL="postgresql://..."
   npm run db:push:pg
   npx prisma generate --schema=prisma/schema.postgres.prisma
   npm run db:seed
   ```
4. Set `VITE_API_URL` on the client Vercel project to your server's Vercel URL and redeploy the client.

### Server on Coolify (if you have a VPS)

A production [`server/Dockerfile`](./server/Dockerfile) is included for Coolify:

1. In Coolify, add a **New Resource → Application (Public/Private Git Repository)** pointing to this repo.
2. Set **Build Pack** to `Dockerfile`, **Base Directory** to `/server`, and **Ports Exposes** to `4000`.
3. Under **Storages**, add a persistent volume mounted at `/var/data` (keeps `dev.db` across redeploys).
4. Under **Environment Variables**, set:
   - `JWT_SECRET` — any long random string.
   - `CORS_ORIGIN` — your Vercel URL (e.g. `https://your-app.vercel.app`).
   - (`DATABASE_URL=file:/var/data/dev.db` and `PORT=4000` are already set as defaults in the Dockerfile.)
5. Deploy, then open the Coolify container **Terminal** once and run `npm run db:seed` to create the
   sample admin/student accounts (change the admin password right away).

### Server on Render

A [`render.yaml`](./render.yaml) blueprint is included at the repo root. In the Render dashboard, choose
"New > Blueprint" and point it at this repo; it will provision a web service rooted at `server/` with a
1GB persistent disk mounted at `/var/data` for `dev.db`. You'll be prompted to set the secret env vars:

- `JWT_SECRET` - any long random string.
- `CORS_ORIGIN` - the client's deployed URL (e.g. `https://your-app.vercel.app`), so the API only accepts
  browser requests from your frontend.

> **Cost note:** Render's Free compute plan does not support persistent disks, so it can't reliably keep
> the SQLite file between deploys/restarts. The blueprint uses the smallest paid plan (`0.5c-512mb`,
> currently ~$7/month) instead. If you want to stay on Render's free tier, you'd need to migrate the
> database to a managed Postgres instance first (see "Protecting your data" below).

After the first deploy, open a shell on the Render service and run `npm run db:seed` once to create the
sample admin/student accounts (then change the admin password via the app, or edit `seed.ts` first).

### Client on Vercel

Import this repo into Vercel and set the project's **Root Directory** to `client`. Vercel auto-detects the
Vite framework preset; [`client/vercel.json`](./client/vercel.json) adds an SPA rewrite so client-side
routes (e.g. `/admin/cohorts/:id`) work on a hard refresh. Set one environment variable in the Vercel
project settings:

- `VITE_API_URL` - the Render service's URL (e.g. `https://tech-tracking-api.onrender.com`, no trailing
  slash/`/api`). Leave this unset for local dev, where Vite's proxy already forwards `/api` to `localhost:4000`.

## Protecting your data

- **Back up the database regularly**: run `npm run db:backup` in `server/` to copy `prisma/dev.db` into
  `server/backups/` with a timestamp. Schedule this (e.g. Windows Task Scheduler, cron) for production use.
- **Never commit `.env` or `*.db` files** - they're already excluded via `.gitignore`.
- Foreign-key constraints in the schema mean a student can't be orphaned from a cohort, and progress/attendance
  can't reference a deleted module/session - data stays consistent even with bulk edits.
- For multi-admin/production use, move the database to a managed Postgres instance (change the `provider`
  in `schema.prisma` and `DATABASE_URL` in `.env`) so you get automatic hosted backups.

## Key API endpoints

| Method | Endpoint                         | Description                                   |
| ------ | --------------------------------- | ---------------------------------------------- |
| POST   | `/api/auth/login`                 | Log in, returns a JWT                           |
| GET/POST | `/api/programmes`                | List/create programmes (admin)                  |
| GET/POST | `/api/cohorts`                   | List/create cohorts (admin)                     |
| GET    | `/api/cohorts/:id/stats`          | Completion/attendance rate for a cohort         |
| GET/POST | `/api/modules`                   | List/create curriculum modules (admin)          |
| GET/POST | `/api/students`                  | List/create students, incl. CSV bulk import (admin) |
| POST   | `/api/sessions`                   | Create a class session for attendance (admin)   |
| POST   | `/api/attendance`                 | Bulk mark attendance for a session (admin)      |
| POST   | `/api/progress`                   | Bulk mark module progress/scores (admin)        |
| GET    | `/api/me`                         | Logged-in student's own dashboard data          |

## Next steps (not yet built)

- Certificates on programme completion
- Email/SMS reminders for upcoming sessions
- Badges/gamification for the student portal
- Admin-facing CSV export of cohort reports
