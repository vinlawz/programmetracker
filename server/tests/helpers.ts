import bcrypt from "bcryptjs";
import { prisma } from "../src/prisma";
import { signToken } from "../src/utils/jwt";

// Deletes all rows (in FK-safe order) so each test file starts from a clean slate.
export async function resetDb() {
  await prisma.attendance.deleteMany();
  await prisma.progress.deleteMany();
  await prisma.session.deleteMany();
  await prisma.student.deleteMany();
  await prisma.module.deleteMany();
  await prisma.cohort.deleteMany();
  await prisma.programme.deleteMany();
  await prisma.user.deleteMany();
}

// Signs a valid admin JWT directly, without needing a real seeded admin user -
// requireAuth only verifies/decodes the token, it never looks the user up in the DB.
export function adminToken() {
  return signToken({ userId: "test-admin", role: "ADMIN", studentId: null });
}

export function studentToken(studentId: string) {
  return signToken({ userId: "test-student-user", role: "STUDENT", studentId });
}

export async function createProgramme(overrides: Partial<{ name: string; description: string }> = {}) {
  return prisma.programme.create({
    data: { name: overrides.name ?? "Digital Literacy", description: overrides.description },
  });
}

export async function createCohort(programmeId: string, name = "2026 Intake") {
  return prisma.cohort.create({ data: { name, programmeId } });
}

export async function createModule(programmeId: string, title = "Intro", order = 1) {
  return prisma.module.create({ data: { title, programmeId, order } });
}

export async function createStudentWithLogin(
  cohortId: string,
  email = "student@example.com",
  password = "Student123!"
) {
  const passwordHash = await bcrypt.hash(password, 10);
  return prisma.student.create({
    data: {
      firstName: "Test",
      lastName: "Student",
      email,
      cohort: { connect: { id: cohortId } },
      user: { create: { email, passwordHash, role: "STUDENT" } },
    },
  });
}
