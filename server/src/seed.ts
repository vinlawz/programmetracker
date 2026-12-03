import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";

// Seeds one admin account plus a sample programme/cohort/module/student so the
// app is immediately usable after `npm run db:seed`. Safe to re-run (idempotent).
async function main() {
  if (process.argv.includes("--if-empty")) {
    const existingUsers = await prisma.user.count();
    if (existingUsers > 0) {
      console.log("Database already seeded; skipping.");
      return;
    }
  }

  const adminEmail = "admin@example.com";
  const adminPassword = "ChangeMe123!";

  const passwordHash = await bcrypt.hash(adminPassword, 10);
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: { email: adminEmail, passwordHash, role: "ADMIN" },
  });

  const programme = await prisma.programme.upsert({
    where: { id: "seed-programme-digital-literacy" },
    update: {},
    create: {
      id: "seed-programme-digital-literacy",
      name: "Digital Literacy",
      description: "Foundational digital skills programme",
      modules: {
        create: [
          { title: "Intro to Computers", order: 1 },
          { title: "Internet & Email Basics", order: 2 },
          { title: "Spreadsheets Essentials", order: 3 },
        ],
      },
    },
  });

  const cohort = await prisma.cohort.upsert({
    where: { id: "seed-cohort-2026-nairobi" },
    update: {},
    create: {
      id: "seed-cohort-2026-nairobi",
      name: "2026 Intake - Nairobi",
      programmeId: programme.id,
    },
  });

  const studentPassword = await bcrypt.hash("Student123!", 10);
  await prisma.student.upsert({
    where: { email: "jane.student@example.com" },
    update: {},
    create: {
      firstName: "Jane",
      lastName: "Student",
      email: "jane.student@example.com",
      cohort: { connect: { id: cohort.id } },
      user: {
        create: {
          email: "jane.student@example.com",
          passwordHash: studentPassword,
          role: "STUDENT",
        },
      },
    },
  });

  console.log("Seed complete:");
  console.log(`  Admin login:   ${adminEmail} / ${adminPassword}`);
  console.log(`  Student login: jane.student@example.com / Student123!`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
