import { Router } from "express";
import { z } from "zod";
import { prisma } from "../prisma";
import { requireAuth, requireRole } from "../middleware/auth";

export const sessionsRouter = Router();

sessionsRouter.use(requireAuth);

sessionsRouter.get("/", async (req, res) => {
  const { cohortId } = req.query;
  const sessions = await prisma.session.findMany({
    where: cohortId ? { cohortId: String(cohortId) } : undefined,
    orderBy: { date: "desc" },
  });
  res.json(sessions);
});

const sessionSchema = z.object({
  cohortId: z.string().min(1),
  date: z.coerce.date(),
  topic: z.string().optional(),
});

sessionsRouter.post("/", requireRole("ADMIN"), async (req, res) => {
  const parsed = sessionSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues });
  const session = await prisma.session.create({ data: parsed.data });
  res.status(201).json(session);
});

sessionsRouter.delete("/:id", requireRole("ADMIN"), async (req, res) => {
  await prisma.session.delete({ where: { id: String(req.params.id) } });
  res.status(204).send();
});
