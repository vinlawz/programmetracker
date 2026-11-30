import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "../prisma";
import { requireAuth, requireRole } from "../middleware/auth";

export const studentsRouter = Router();

studentsRouter.use(requireAuth, requireRole("ADMIN"));

studentsRouter.get("/", async (req, res) => {
  const { cohortId } = req.query;
  const students = await prisma.student.findMany({
    where: cohortId ? { cohortId: String(cohortId) } : undefined,
    include: { cohort: { include: { programme: true } }, user: { select: { email: true } } },
    orderBy: { createdAt: "desc" },
  });
  res.json(students);
});

studentsRouter.get("/:id", async (req, res) => {
  const student = await prisma.student.findUnique({
    where: { id: String(req.params.id) },
    include: {
      cohort: { include: { programme: { include: { modules: true } } } },
      progress: { include: { module: true } },
      attendance: { include: { session: true } },
      user: { select: { email: true } },
    },
  });
  if (!student) return res.status(404).json({ error: "Student not found" });
  res.json(student);
});

const studentSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  cohortId: z.string().min(1),
  createLogin: z.boolean().optional(),
  password: z.string().min(6).optional(),
});

async function createStudentWithOptionalLogin(data: z.infer<typeof studentSchema>) {
  const { createLogin, password, cohortId, ...rest } = data;

  if (createLogin) {
    if (!rest.email || !password) {
      throw new Error("Email and password are required to create a student login");
    }
    const passwordHash = await bcrypt.hash(password, 10);
    return prisma.student.create({
      data: {
        ...rest,
        cohort: { connect: { id: cohortId } },
        user: {
          create: { email: rest.email, passwordHash, role: "STUDENT" },
        },
      },
      include: { user: { select: { email: true } } },
    });
  }

  return prisma.student.create({ data: { ...rest, cohortId } });
}

studentsRouter.post("/", async (req, res, next) => {
  const parsed = studentSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues });
  try {
    const student = await createStudentWithOptionalLogin(parsed.data);
    res.status(201).json(student);
  } catch (err) {
    // Let the centralized handler translate Prisma errors (e.g. duplicate email) into
    // a clean response; only our own validation errors are handled here.
    if (err instanceof Prisma.PrismaClientKnownRequestError) return next(err);
    res.status(400).json({ error: (err as Error).message });
  }
});

// Bulk import students from CSV text with header: firstName,lastName,email,phone
// Designed for pasting an exported spreadsheet - no login accounts are created here.
const importSchema = z.object({
  cohortId: z.string().min(1),
  csv: z.string().min(1),
});

studentsRouter.post("/import", async (req, res) => {
  const parsed = importSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues });
  const { cohortId, csv } = parsed.data;

  const lines = csv.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) {
    return res.status(400).json({ error: "CSV must have a header row and at least one data row" });
  }
  const header = lines[0].split(",").map((h) => h.trim().toLowerCase());
  const required = ["firstname", "lastname"];
  if (!required.every((col) => header.includes(col))) {
    return res.status(400).json({ error: "CSV header must include firstName,lastName" });
  }

  const rows = lines.slice(1).map((line) => {
    const cells = line.split(",").map((c) => c.trim());
    const row: Record<string, string> = {};
    header.forEach((col, i) => (row[col] = cells[i] ?? ""));
    return row;
  });

  const created = await prisma.$transaction(
    rows
      .filter((r) => r.firstname && r.lastname)
      .map((r) =>
        prisma.student.create({
          data: {
            firstName: r.firstname,
            lastName: r.lastname,
            email: r.email || undefined,
            phone: r.phone || undefined,
            cohortId,
          },
        })
      )
  );

  res.status(201).json({ imported: created.length });
});

studentsRouter.put("/:id", async (req, res) => {
  const parsed = studentSchema
    .omit({ createLogin: true, password: true })
    .partial()
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues });
  const student = await prisma.student.update({
    where: { id: String(req.params.id) },
    data: parsed.data,
  });
  res.json(student);
});

studentsRouter.delete("/:id", async (req, res) => {
  await prisma.student.delete({ where: { id: String(req.params.id) } });
  res.status(204).send();
});
