import { Router } from "express";
import { z } from "zod";
import { prisma } from "../prisma";
import { requireAuth, requireRole } from "../middleware/auth";

export const modulesRouter = Router();

modulesRouter.use(requireAuth);

modulesRouter.get("/", async (req, res) => {
  const { programmeId } = req.query;
  const modules = await prisma.module.findMany({
    where: programmeId ? { programmeId: String(programmeId) } : undefined,
    orderBy: { order: "asc" },
  });
  res.json(modules);
});

const moduleSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  order: z.coerce.number().int().optional(),
  programmeId: z.string().min(1),
});

modulesRouter.post("/", requireRole("ADMIN"), async (req, res) => {
  const parsed = moduleSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues });
  const module = await prisma.module.create({ data: parsed.data });
  res.status(201).json(module);
});

modulesRouter.put("/:id", requireRole("ADMIN"), async (req, res) => {
  const parsed = moduleSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues });
  const module = await prisma.module.update({
    where: { id: String(req.params.id) },
    data: parsed.data,
  });
  res.json(module);
});

modulesRouter.delete("/:id", requireRole("ADMIN"), async (req, res) => {
  await prisma.module.delete({ where: { id: String(req.params.id) } });
  res.status(204).send();
});
