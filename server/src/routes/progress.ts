import { Router } from "express";
import { z } from "zod";
import { prisma } from "../prisma";
import { requireAuth, requireRole } from "../middleware/auth";

export const progressRouter = Router();

progressRouter.use(requireAuth);

progressRouter.get("/", requireRole("ADMIN"), async (req, res) => {
  const { moduleId, studentId } = req.query;
  const records = await prisma.progress.findMany({
    where: {
      moduleId: moduleId ? String(moduleId) : undefined,
      studentId: studentId ? String(studentId) : undefined,
    },
    include: { student: true, module: true },
  });
  res.json(records);
});

const bulkSchema = z.object({
  moduleId: z.string().min(1),
  records: z.array(
    z.object({
      studentId: z.string().min(1),
      status: z.enum(["NOT_STARTED", "IN_PROGRESS", "COMPLETED"]),
      score: z.coerce.number().min(0).max(100).optional(),
    })
  ),
});

// Upserts progress for every student in one call - used by the "grade module" screen.
progressRouter.post("/", requireRole("ADMIN"), async (req, res) => {
  const parsed = bulkSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues });
  const { moduleId, records } = parsed.data;

  const results = await prisma.$transaction(
    records.map((r) =>
      prisma.progress.upsert({
        where: { studentId_moduleId: { studentId: r.studentId, moduleId } },
        update: {
          status: r.status,
          score: r.score,
          completedAt: r.status === "COMPLETED" ? new Date() : null,
        },
        create: {
          studentId: r.studentId,
          moduleId,
          status: r.status,
          score: r.score,
          completedAt: r.status === "COMPLETED" ? new Date() : null,
        },
      })
    )
  );

  res.json({ updated: results.length });
});
