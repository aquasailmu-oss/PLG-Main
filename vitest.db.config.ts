import { defineConfig } from "vitest/config";

// Needs `npm run db:start`. Kept apart so that `npm test` runs anywhere.
export default defineConfig({
  test: { include: ["tests/db/**/*.test.ts"], environment: "node", testTimeout: 30_000, fileParallelism: false, hookTimeout: 30_000 },
});
