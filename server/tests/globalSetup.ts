import { execFileSync } from "node:child_process";
import { existsSync, unlinkSync } from "node:fs";
import path from "node:path";

// Runs once before the whole test suite: creates a fresh SQLite test database
// by applying the existing Prisma migrations, so schema stays in sync with prisma/schema.prisma.
export default async function globalSetup() {
  const dbPath = path.resolve(__dirname, "../prisma/test.db");
  if (existsSync(dbPath)) unlinkSync(dbPath);

  execFileSync("npx", ["prisma", "migrate", "deploy"], {
    cwd: path.resolve(__dirname, ".."),
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: "file:./test.db" },
    shell: true,
  });

  return async () => {
    if (existsSync(dbPath)) unlinkSync(dbPath);
  };
}
