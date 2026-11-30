import { Router } from "express";
import { z } from "zod";
import { prisma } from "../prisma";
import { requireAuth, requireRole } from "../middleware/auth";

export const attendanceRouter = Router();

attendanceRouter.use(requireAuth);

attendanceRouter.get("/", requireRole("ADMIN"), async (req, res) => {
  const { sessionId } = req.query;
  if (!sessionId) return res.status(400).json({ error: "sessionId query param is required" });
  const records = await prisma.attendance.findMany({
    where: { sessionId: String(sessionId) },
    include: { student: true },
  });
  res.json(records);
});

const bulkSchema = z.object({
  sessionId: z.string().min(1),
  records: z.array(
    z.object({
      studentId: z.string().min(1),
      status: z.enum(["PRESENT", "ABSENT", "LATE", "EXCUSED"]),
    })
  ),
});

// Upserts attendance for every student in one call - used by the "take attendance" screen.
attendanceRouter.post("/", requireRole("ADMIN"), async (req, res) => {
  const parsed = bulkSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues });
  const { sessionId, records } = parsed.data;

  const results = await prisma.$transaction(
    records.map((r) =>
      prisma.attendance.upsert({
        where: { studentId_sessionId: { studentId: r.studentId, sessionId } },
        update: { status: r.status },
        create: { studentId: r.studentId, sessionId, status: r.status },
      })
    )
  );

  res.json({ updated: results.length });
});
