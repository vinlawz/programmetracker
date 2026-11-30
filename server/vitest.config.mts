import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    // Dedicated test database + secret so tests never touch the real dev.db.
    env: {
      DATABASE_URL: "file:./test.db",
      JWT_SECRET: "test-only-secret",
      PORT: "4999",
    },
    globalSetup: ["./tests/globalSetup.ts"],
    // The suite shares one SQLite file; run test files one at a time to avoid write conflicts,
    // and reuse a single worker (no per-file isolation) since each test resets its own data.
    fileParallelism: false,
    isolate: false,
  },
});
