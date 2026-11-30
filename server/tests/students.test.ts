import { afterAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";
import { prisma } from "../src/prisma";
import { adminToken, createCohort, createProgramme, resetDb } from "./helpers";

const app = createApp();

describe("Students API", () => {
  beforeEach(resetDb);
  afterAll(() => prisma.$disconnect());

  it("creates a student with a portal login", async () => {
    const programme = await createProgramme();
    const cohort = await createCohort(programme.id);
    const token = adminToken();

    const res = await request(app)
      .post("/api/students")
      .set("Authorization", `Bearer ${token}`)
      .send({
        firstName: "Jane",
        lastName: "Doe",
        email: "jane@test.com",
        cohortId: cohort.id,
        createLogin: true,
        password: "Password1!",
      });

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ email: "jane@test.com" });
  });

  it("returns a clean 400 when createLogin is set without a password", async () => {
    const programme = await createProgramme();
    const cohort = await createCohort(programme.id);
    const token = adminToken();

    const res = await request(app)
      .post("/api/students")
      .set("Authorization", `Bearer ${token}`)
      .send({ firstName: "Jane", lastName: "Doe", email: "jane@test.com", cohortId: cohort.id, createLogin: true });

    expect(res.status).toBe(400);
  });

  // Regression test: duplicate emails used to leak a raw Prisma stack trace via a 400/500
  // instead of a clean conflict response.
  it("returns a clean 409 (not a raw Prisma error) for a duplicate email", async () => {
    const programme = await createProgramme();
    const cohort = await createCohort(programme.id);
    const token = adminToken();

    await prisma.student.create({
      data: { firstName: "Existing", lastName: "Student", email: "dup@test.com", cohortId: cohort.id },
    });

    const res = await request(app)
      .post("/api/students")
      .set("Authorization", `Bearer ${token}`)
      .send({ firstName: "New", lastName: "Student", email: "dup@test.com", cohortId: cohort.id });

    expect(res.status).toBe(409);
    expect(res.body.error).not.toMatch(/prisma/i);
    expect(res.body.error).not.toMatch(/\.ts:\d+/); // no file/line references from a stack trace
  });

  it("imports students in bulk via CSV and reports a clean conflict on duplicates", async () => {
    const programme = await createProgramme();
    const cohort = await createCohort(programme.id);
    const token = adminToken();

    const csv = "firstName,lastName,email,phone\nJohn,Doe,john@test.com,0700000000\nMary,Smith,,";
    const res = await request(app)
      .post("/api/students/import")
      .set("Authorization", `Bearer ${token}`)
      .send({ cohortId: cohort.id, csv });

    expect(res.status).toBe(201);
    expect(res.body.imported).toBe(2);

    const dupRes = await request(app)
      .post("/api/students/import")
      .set("Authorization", `Bearer ${token}`)
      .send({ cohortId: cohort.id, csv: "firstName,lastName,email\nDup,User,john@test.com" });

    expect(dupRes.status).toBe(409);
  });
});
