import { afterAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";
import { prisma } from "../src/prisma";
import { adminToken, createCohort, createModule, createProgramme, createStudentWithLogin, resetDb } from "./helpers";

const app = createApp();

describe("Attendance & Progress bulk APIs", () => {
  beforeEach(resetDb);
  afterAll(() => prisma.$disconnect());

  it("upserts attendance for a session and lets re-submission update existing records", async () => {
    const programme = await createProgramme();
    const cohort = await createCohort(programme.id);
    const student = await createStudentWithLogin(cohort.id);
    const session = await prisma.session.create({ data: { cohortId: cohort.id, date: new Date() } });
    const token = adminToken();

    const first = await request(app)
      .post("/api/attendance")
      .set("Authorization", `Bearer ${token}`)
      .send({ sessionId: session.id, records: [{ studentId: student.id, status: "PRESENT" }] });
    expect(first.status).toBe(200);
    expect(first.body.updated).toBe(1);

    const second = await request(app)
      .post("/api/attendance")
      .set("Authorization", `Bearer ${token}`)
      .send({ sessionId: session.id, records: [{ studentId: student.id, status: "ABSENT" }] });
    expect(second.status).toBe(200);

    const stored = await prisma.attendance.findMany({ where: { sessionId: session.id } });
    expect(stored).toHaveLength(1);
    expect(stored[0].status).toBe("ABSENT");
  });

  it("upserts progress and sets completedAt only when status is COMPLETED", async () => {
    const programme = await createProgramme();
    const cohort = await createCohort(programme.id);
    const module = await createModule(programme.id);
    const student = await createStudentWithLogin(cohort.id);
    const token = adminToken();

    const res = await request(app)
      .post("/api/progress")
      .set("Authorization", `Bearer ${token}`)
      .send({ moduleId: module.id, records: [{ studentId: student.id, status: "COMPLETED", score: 88 }] });

    expect(res.status).toBe(200);
    const stored = await prisma.progress.findUniqueOrThrow({
      where: { studentId_moduleId: { studentId: student.id, moduleId: module.id } },
    });
    expect(stored.score).toBe(88);
    expect(stored.completedAt).not.toBeNull();
  });

  it("rejects an invalid attendance status", async () => {
    const programme = await createProgramme();
    const cohort = await createCohort(programme.id);
    const student = await createStudentWithLogin(cohort.id);
    const session = await prisma.session.create({ data: { cohortId: cohort.id, date: new Date() } });
    const token = adminToken();

    const res = await request(app)
      .post("/api/attendance")
      .set("Authorization", `Bearer ${token}`)
      .send({ sessionId: session.id, records: [{ studentId: student.id, status: "ON_TIME" }] });

    expect(res.status).toBe(400);
  });
});
