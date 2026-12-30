import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    setupFiles: ["./packages/anoma/tests/setup.ts"],
    exclude: ["**/node_modules/**", "**/anoma-app-sdk/**"],
  },
});
