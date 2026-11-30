import { afterAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";
import { prisma } from "../src/prisma";
import { adminToken, createCohort, createModule, createProgramme, createStudentWithLogin, resetDb } from "./helpers";

const app = createApp();

describe("Cohorts API", () => {
  beforeEach(resetDb);
  afterAll(() => prisma.$disconnect());

  // Regression test: GET /cohorts/:id used to omit the `user` relation on students,
  // so the client could never tell which students had portal logins.
  it("includes each student's linked user (portal login) in the cohort detail response", async () => {
    const programme = await createProgramme();
    const cohort = await createCohort(programme.id);
    await createStudentWithLogin(cohort.id, "withlogin@test.com");
    await prisma.student.create({
      data: { firstName: "No", lastName: "Login", cohortId: cohort.id },
    });

    const token = adminToken();
    const res = await request(app).get(`/api/cohorts/${cohort.id}`).set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    const withLogin = res.body.students.find((s: { email: string }) => s.email === "withlogin@test.com");
    const noLogin = res.body.students.find((s: { firstName: string }) => s.firstName === "No");
    expect(withLogin.user).toMatchObject({ email: "withlogin@test.com" });
    expect(noLogin.user).toBeNull();
  });

  it("computes completion and attendance rates", async () => {
    const programme = await createProgramme();
    const cohort = await createCohort(programme.id);
    const module1 = await createModule(programme.id, "Module 1", 1);
    await createModule(programme.id, "Module 2", 2);
    const student = await createStudentWithLogin(cohort.id);

    await prisma.progress.create({
      data: { studentId: student.id, moduleId: module1.id, status: "COMPLETED", completedAt: new Date() },
    });
    const session = await prisma.session.create({ data: { cohortId: cohort.id, date: new Date() } });
    await prisma.attendance.create({ data: { studentId: student.id, sessionId: session.id, status: "PRESENT" } });

    const token = adminToken();
    const res = await request(app)
      .get(`/api/cohorts/${cohort.id}/stats`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      studentCount: 1,
      moduleCount: 2,
      completionRate: 0.5,
      attendanceRate: 1,
    });
  });

  it("returns a null attendance rate when no sessions have been recorded", async () => {
    const programme = await createProgramme();
    const cohort = await createCohort(programme.id);
    await createStudentWithLogin(cohort.id);

    const token = adminToken();
    const res = await request(app)
      .get(`/api/cohorts/${cohort.id}/stats`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.body.attendanceRate).toBeNull();
  });
});
