import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.{js,mjs}"],
    globalSetup: ["./tests/setup/next-server.mjs"],
    expect: {
      requireAssertions: true,
    },
    testTimeout: 15_000,
    hookTimeout: 30_000,
  },
});
