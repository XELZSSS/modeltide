import { API_PREFIX } from "../constants.ts";
import { classesRule } from "./classes.ts";
import { createGuardContext, type GuardRule } from "./context.ts";
import { pagesRule, runtimeRule } from "./pages.ts";
import { structureRule } from "./structure.ts";
import { tokensRule } from "./tokens.ts";
import { testsRule } from "./tests.ts";

const GUARD_RULES: readonly GuardRule[] = [
  tokensRule,
  classesRule,
  structureRule,
  pagesRule(API_PREFIX),
  runtimeRule,
  testsRule,
];

export const GUARD_WATCHES = {
  files: new Set(GUARD_RULES.flatMap((rule) => rule.watches)),
  prefixes: GUARD_RULES.flatMap((rule) => (rule.watchesPrefix === undefined ? [] : [rule.watchesPrefix])),
};

export function checkConsistency(rootDir: string): void {
  const ctx = createGuardContext(rootDir);
  for (const rule of GUARD_RULES) rule.run(ctx);
}
