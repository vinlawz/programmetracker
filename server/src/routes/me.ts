import { Router } from "express";
import { prisma } from "../prisma";
import { requireAuth, requireRole } from "../middleware/auth";

export const meRouter = Router();

meRouter.use(requireAuth, requireRole("STUDENT"));

// Returns everything the student portal dashboard needs in one call:
// profile, cohort/programme, per-module progress, and attendance summary.
meRouter.get("/", async (req, res) => {
  const studentId = req.user!.studentId;
  if (!studentId) {
    return res.status(404).json({ error: "No student profile linked to this account" });
  }

  const student = await prisma.student.findUnique({
    where: { id: studentId },
    include: {
      cohort: { include: { programme: { include: { modules: { orderBy: { order: "asc" } } } } } },
      progress: true,
      attendance: { include: { session: true }, orderBy: { session: { date: "desc" } } },
    },
  });
  if (!student) return res.status(404).json({ error: "Student not found" });

  const modules = student.cohort.programme.modules;
  const progressByModule = new Map(student.progress.map((p) => [p.moduleId, p]));
  const moduleProgress = modules.map((m) => ({
    module: { id: m.id, title: m.title, description: m.description, order: m.order },
    status: progressByModule.get(m.id)?.status ?? "NOT_STARTED",
    score: progressByModule.get(m.id)?.score ?? null,
    completedAt: progressByModule.get(m.id)?.completedAt ?? null,
  }));

  const completedCount = moduleProgress.filter((m) => m.status === "COMPLETED").length;
  const completionRate = modules.length ? completedCount / modules.length : 0;

  const attendancePresent = student.attendance.filter((a) =>
    ["PRESENT", "LATE"].includes(a.status)
  ).length;
  const attendanceRate = student.attendance.length
    ? attendancePresent / student.attendance.length
    : null;

  res.json({
    student: {
      id: student.id,
      firstName: student.firstName,
      lastName: student.lastName,
      email: student.email,
    },
    programme: {
      id: student.cohort.programme.id,
      name: student.cohort.programme.name,
    },
    cohort: {
      id: student.cohort.id,
      name: student.cohort.name,
    },
    completionRate,
    attendanceRate,
    moduleProgress,
    attendance: student.attendance.map((a) => ({
      id: a.id,
      date: a.session.date,
      topic: a.session.topic,
      status: a.status,
    })),
  });
});
