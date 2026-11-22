import { defineConfig } from "vitest/config";
import { srcAlias } from "./vite.shared.ts";

export default defineConfig({
  resolve: {
    alias: srcAlias,
  },
  test: {
    teardownTimeout: 5000,
    isolate: false,
    include: ["src/**/*.{test,spec}.ts"],
  },
});
