import { Router } from "express";
import { z } from "zod";
import { prisma } from "../prisma";
import { requireAuth, requireRole } from "../middleware/auth";

export const cohortsRouter = Router();

cohortsRouter.use(requireAuth);

cohortsRouter.get("/", async (req, res) => {
  const { programmeId } = req.query;
  const cohorts = await prisma.cohort.findMany({
    where: programmeId ? { programmeId: String(programmeId) } : undefined,
    include: { programme: true, _count: { select: { students: true } } },
    orderBy: { createdAt: "desc" },
  });
  res.json(cohorts);
});

cohortsRouter.get("/:id", async (req, res) => {
  const cohort = await prisma.cohort.findUnique({
    where: { id: String(req.params.id) },
    include: {
      programme: { include: { modules: { orderBy: { order: "asc" } } } },
      students: { include: { user: { select: { email: true } } } },
      sessions: { orderBy: { date: "asc" } },
    },
  });
  if (!cohort) return res.status(404).json({ error: "Cohort not found" });
  res.json(cohort);
});

// Cohort-level completion/attendance stats for the admin dashboard.
cohortsRouter.get("/:id/stats", async (req, res) => {
  const cohortId = String(req.params.id);
  const cohort = await prisma.cohort.findUnique({
    where: { id: cohortId },
    include: { programme: { include: { modules: true } }, students: true },
  });
  if (!cohort) return res.status(404).json({ error: "Cohort not found" });

  const studentIds = cohort.students.map((s) => s.id);
  const moduleCount = cohort.programme.modules.length;
  const totalExpected = studentIds.length * moduleCount;

  const completedCount = totalExpected
    ? await prisma.progress.count({
        where: { studentId: { in: studentIds }, status: "COMPLETED" },
      })
    : 0;

  const attendanceTotal = await prisma.attendance.count({
    where: { studentId: { in: studentIds } },
  });
  const attendancePresent = await prisma.attendance.count({
    where: { studentId: { in: studentIds }, status: { in: ["PRESENT", "LATE"] } },
  });

  res.json({
    studentCount: studentIds.length,
    moduleCount,
    completionRate: totalExpected ? completedCount / totalExpected : 0,
    attendanceRate: attendanceTotal ? attendancePresent / attendanceTotal : null,
  });
});

const cohortSchema = z.object({
  name: z.string().min(1),
  programmeId: z.string().min(1),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
});

cohortsRouter.post("/", requireRole("ADMIN"), async (req, res) => {
  const parsed = cohortSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues });
  const cohort = await prisma.cohort.create({ data: parsed.data });
  res.status(201).json(cohort);
});

cohortsRouter.put("/:id", requireRole("ADMIN"), async (req, res) => {
  const parsed = cohortSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues });
  const cohort = await prisma.cohort.update({
    where: { id: String(req.params.id) },
    data: parsed.data,
  });
  res.json(cohort);
});

cohortsRouter.delete("/:id", requireRole("ADMIN"), async (req, res) => {
  await prisma.cohort.delete({ where: { id: String(req.params.id) } });
  res.status(204).send();
});
