import { Router } from "express";
import { z } from "zod";
import { prisma } from "../prisma";
import { requireAuth, requireRole } from "../middleware/auth";

export const programmesRouter = Router();

programmesRouter.use(requireAuth);

programmesRouter.get("/", async (_req, res) => {
  const programmes = await prisma.programme.findMany({
    include: { _count: { select: { cohorts: true, modules: true } } },
    orderBy: { createdAt: "desc" },
  });
  res.json(programmes);
});

programmesRouter.get("/:id", async (req, res) => {
  const programme = await prisma.programme.findUnique({
    where: { id: String(req.params.id) },
    include: { cohorts: true, modules: { orderBy: { order: "asc" } } },
  });
  if (!programme) return res.status(404).json({ error: "Programme not found" });
  res.json(programme);
});

const programmeSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
});

programmesRouter.post("/", requireRole("ADMIN"), async (req, res) => {
  const parsed = programmeSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues });
  const programme = await prisma.programme.create({ data: parsed.data });
  res.status(201).json(programme);
});

programmesRouter.put("/:id", requireRole("ADMIN"), async (req, res) => {
  const parsed = programmeSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues });
  const programme = await prisma.programme.update({
    where: { id: String(req.params.id) },
    data: parsed.data,
  });
  res.json(programme);
});

programmesRouter.delete("/:id", requireRole("ADMIN"), async (req, res) => {
  await prisma.programme.delete({ where: { id: String(req.params.id) } });
  res.status(204).send();
});
