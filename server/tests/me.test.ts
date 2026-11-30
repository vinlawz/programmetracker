import { afterAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";
import { prisma } from "../src/prisma";
import {
  adminToken,
  createCohort,
  createModule,
  createProgramme,
  createStudentWithLogin,
  resetDb,
  studentToken,
} from "./helpers";

const app = createApp();

describe("GET /api/me", () => {
  beforeEach(resetDb);
  afterAll(() => prisma.$disconnect());

  it("returns the student's own dashboard with completion/attendance rates", async () => {
    const programme = await createProgramme();
    const cohort = await createCohort(programme.id);
    const module1 = await createModule(programme.id, "Module 1", 1);
    await createModule(programme.id, "Module 2", 2);
    const student = await createStudentWithLogin(cohort.id);

    await prisma.progress.create({
      data: { studentId: student.id, moduleId: module1.id, status: "COMPLETED", score: 95, completedAt: new Date() },
    });

    const token = studentToken(student.id);
    const res = await request(app).get("/api/me").set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.completionRate).toBe(0.5);
    expect(res.body.moduleProgress).toHaveLength(2);
    expect(res.body.moduleProgress.find((m: { status: string }) => m.status === "COMPLETED").score).toBe(95);
  });

  it("blocks admins from using the student-only /me endpoint", async () => {
    const token = adminToken();
    const res = await request(app).get("/api/me").set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  it("returns 404 when the token's studentId has no matching student", async () => {
    const token = studentToken("does-not-exist");
    const res = await request(app).get("/api/me").set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(404);
  });
});
