import { afterAll, beforeEach, describe, expect, it } from "vitest";
import bcrypt from "bcryptjs";
import request from "supertest";
import { createApp } from "../src/app";
import { prisma } from "../src/prisma";
import { resetDb } from "./helpers";

const app = createApp();

describe("POST /api/auth/login", () => {
  beforeEach(resetDb);
  afterAll(() => prisma.$disconnect());

  it("logs in with correct credentials and returns a token + user", async () => {
    const passwordHash = await bcrypt.hash("Secret123!", 10);
    await prisma.user.create({
      data: { email: "admin@test.com", passwordHash, role: "ADMIN" },
    });

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "admin@test.com", password: "Secret123!" });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ email: "admin@test.com", role: "ADMIN" });
  });

  it("rejects an incorrect password", async () => {
    const passwordHash = await bcrypt.hash("Secret123!", 10);
    await prisma.user.create({
      data: { email: "admin@test.com", passwordHash, role: "ADMIN" },
    });

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "admin@test.com", password: "WrongPassword" });

    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/invalid/i);
  });

  it("rejects an unknown email", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "nobody@test.com", password: "Secret123!" });

    expect(res.status).toBe(401);
  });

  it("returns 400 when email/password are missing", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: "admin@test.com" });
    expect(res.status).toBe(400);
  });
});
