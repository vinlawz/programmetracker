import cors from "cors";
import express from "express";
import { Prisma } from "@prisma/client";
import { authRouter } from "./routes/auth";
import { programmesRouter } from "./routes/programmes";
import { cohortsRouter } from "./routes/cohorts";
import { modulesRouter } from "./routes/modules";
import { studentsRouter } from "./routes/students";
import { sessionsRouter } from "./routes/sessions";
import { attendanceRouter } from "./routes/attendance";
import { progressRouter } from "./routes/progress";
import { meRouter } from "./routes/me";

// Builds the Express app without starting a listener, so it can be reused by the
// local dev server (index.ts), serverless deployments (api/index.ts), and tests (supertest).
export function createApp() {
  const app = express();
  const rawOrigin = process.env.CORS_ORIGIN;
  const allowedOrigins = rawOrigin
    ? rawOrigin
        .split(",")
        .map((o) => o.trim().replace(/\/+$/, ""))
        .filter(Boolean)
    : [];
  app.use(cors(allowedOrigins.length > 0 ? { origin: allowedOrigins } : undefined));
  app.use(express.json());

  app.get("/api/health", (_req, res) => res.json({ ok: true }));

  app.use("/api/auth", authRouter);
  app.use("/api/programmes", programmesRouter);
  app.use("/api/cohorts", cohortsRouter);
  app.use("/api/modules", modulesRouter);
  app.use("/api/students", studentsRouter);
  app.use("/api/sessions", sessionsRouter);
  app.use("/api/attendance", attendanceRouter);
  app.use("/api/progress", progressRouter);
  app.use("/api/me", meRouter);

  // Centralized error handler so unexpected failures return JSON, not an HTML stack trace.
  // Prisma's known request errors (unique constraint, missing record, bad foreign key, etc.)
  // are translated into clean 4xx responses instead of leaking raw error text or falling
  // through as an opaque 500.
  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      switch (err.code) {
        case "P2002": {
          const target = Array.isArray(err.meta?.target) ? err.meta.target.join(", ") : "field";
          return res.status(409).json({ error: `A record with that ${target} already exists` });
        }
        case "P2025":
          return res.status(404).json({ error: "Record not found" });
        case "P2003":
          return res.status(400).json({ error: "Referenced record does not exist" });
        default:
          break;
      }
    }

    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  });

  return app;
}
