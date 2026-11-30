import "dotenv/config";
import cors from "cors";
import express from "express";
import { authRouter } from "./routes/auth";
import { programmesRouter } from "./routes/programmes";
import { cohortsRouter } from "./routes/cohorts";
import { modulesRouter } from "./routes/modules";
import { studentsRouter } from "./routes/students";
import { sessionsRouter } from "./routes/sessions";
import { attendanceRouter } from "./routes/attendance";
import { progressRouter } from "./routes/progress";
import { meRouter } from "./routes/me";

const app = express();
app.use(cors());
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
app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

const PORT = Number(process.env.PORT) || 4000;
app.listen(PORT, () => {
  console.log(`API server listening on http://localhost:${PORT}`);
});
