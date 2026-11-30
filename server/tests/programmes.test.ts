import { afterAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";
import { prisma } from "../src/prisma";
import { adminToken, createProgramme, resetDb, studentToken } from "./helpers";

const app = createApp();

describe("Programmes API", () => {
  beforeEach(resetDb);
  afterAll(() => prisma.$disconnect());

  it("requires authentication", async () => {
    const res = await request(app).get("/api/programmes");
    expect(res.status).toBe(401);
  });

  it("lets an admin create and then fetch a programme", async () => {
    const token = adminToken();
    const createRes = await request(app)
      .post("/api/programmes")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Programming", description: "Intro to coding" });

    expect(createRes.status).toBe(201);
    expect(createRes.body.name).toBe("Programming");

    const listRes = await request(app).get("/api/programmes").set("Authorization", `Bearer ${token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body).toHaveLength(1);
    expect(listRes.body[0]).toMatchObject({ name: "Programming", _count: { cohorts: 0, modules: 0 } });
  });

  it("blocks students from creating a programme", async () => {
    const token = studentToken("some-student-id");
    const res = await request(app)
      .post("/api/programmes")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Programming" });

    expect(res.status).toBe(403);
  });

  it("returns 404 for an unknown programme id", async () => {
    const token = adminToken();
    const res = await request(app).get("/api/programmes/does-not-exist").set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(404);
  });

  it("deletes a programme", async () => {
    const programme = await createProgramme();
    const token = adminToken();

    const res = await request(app)
      .delete(`/api/programmes/${programme.id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(204);

    const getRes = await request(app)
      .get(`/api/programmes/${programme.id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(getRes.status).toBe(404);
  });
});
