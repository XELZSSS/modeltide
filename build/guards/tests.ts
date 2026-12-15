import { listDirRecursive, type GuardContext, type GuardRule } from "./context.ts";

const FROZEN_TEST_FILES: readonly string[] = [
  "src/client/api/api.test.ts",
  "src/client/components/charts/chart-geometry.test.ts",
  "src/client/components/table/table.test.ts",
  "src/client/pages/compare/winner.test.ts",
  "src/client/pages/home/use-home-stats.test.ts",
  "src/client/pages/pages.test.ts",
  "src/client/search/search.test.ts",
  "src/client/stores/stores.test.ts",
  "src/client/utils/compare-logic.test.ts",
  "src/server/aa/aa.test.ts",
  "src/server/aa/parse/assemble.test.ts",
  "src/server/api/api.test.ts",
  "src/server/cache/cache.test.ts",
  "src/server/formats/formats.test.ts",
  "src/server/huggingface/parse.test.ts",
  "src/server/openrouter/parse.test.ts",
  "src/server/sources.test.ts",
  "src/server/core/pipeline.test.ts",
  "src/server/upstream/upstream.test.ts",
  "src/shared/config/time.test.ts",
  "src/shared/utils/format.test.ts",
  "src/shared/utils/pricing.test.ts",
];

const TEST_FILE_RE = /\.(?:test|spec)\.ts$/;

function assertFrozenTestFiles(ctx: GuardContext): void {
  const found = listDirRecursive(ctx.rootDir, "src")
    .map((rel) => `src/${rel.replaceAll("\\", "/")}`)
    .filter((rel) => TEST_FILE_RE.test(rel));
  const frozen = new Set(FROZEN_TEST_FILES);
  const added = found.filter((rel) => !frozen.has(rel));
  if (added.length > 0) {
    throw new Error(
      `${added.join(", ")}: the Vitest file set is frozen at ${FROZEN_TEST_FILES.length} files. Add the coverage to an ` +
        "existing suite, or extend src/test/fixtures.ts — a new *.test.ts / *.spec.ts is a deliberate edit of " +
        "build/guards/tests.ts.",
    );
  }
  const missing = FROZEN_TEST_FILES.filter((rel) => !found.includes(rel));
  if (missing.length > 0) {
    throw new Error(
      `${missing.join(", ")}: listed as part of the frozen Vitest file set but not found. Deleting a suite is the same ` +
        "deliberate edit as adding one; update build/guards/tests.ts together.",
    );
  }
}

export const testsRule: GuardRule = {
  id: "tests",
  watches: ["build/guards/tests.ts"],
  watchesPrefix: "src/",
  run(ctx: GuardContext) {
    assertFrozenTestFiles(ctx);
  },
};
