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
    coverage: {
      provider: "v8",
      include: [
        "src/server/**/*.ts",
        "src/shared/**/*.ts",
        "src/client/utils/compare-logic.ts",
        "src/client/pages/home/use-home-stats.ts",
        "src/client/pages/compare/winner-renderer.ts",
        "src/client/pages/compare/winner-marks.ts",
      ],
      exclude: ["src/**/*.{test,spec}.ts", "src/test/**"],
    },
  },
});
