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
