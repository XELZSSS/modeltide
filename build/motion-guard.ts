import fs from "fs";
import path from "path";
import type { Plugin } from "vite";
import { rootDir } from "../vite.shared.ts";
const MOTION_CSS = path.join(rootDir, "src/styles/motion.css");
const CLIENT_DIR = path.join(rootDir, "src/client");
const MOTION_TIMING = path.join(CLIENT_DIR, "components", "ui", "loading-dots.tsx");
const SOURCE_EXTENSIONS = new Set([".tsx", ".ts"]);

const MOTION_FAST_DECLARATION = /const MOTION_FAST_MS = (\d+);/;

const EXEMPT_DIRS = new Set<string>();

const MOTION_FAMILIES = ["ui-anim", "ui-motion", "ui-press"] as const;

const MOTION_UTILITY = new RegExp(`\\b(?:${MOTION_FAMILIES.join("|")})[a-z0-9-]*`, "g");

const FOREIGN_DURATION = /\bduration-(?!motion-)(\d+|\[[^\]]*\])/g;
const FOREIGN_EASING = /\bease-(?!motion-)(linear|in-out|in|out)\b/g;

const RAW_MILLISECONDS = /\b\d+(?:\.\d+)?ms\b/g;
const RAW_TIME_IN_DECLARATION = /\b(?:transition|animation)(?:-duration)?\s*:[^;{}\n]*?\b\d+(?:\.\d+)?m?s\b/g;
const RAW_EASING = /cubic-bezier\s*\(/g;
const BLANKET_TRANSITION = /\btransition-all\b/g;
const WILL_CHANGE = /\bwill-change\b/g;

function collectSourceFiles(dir: string, out: string[]): void {
  if (EXEMPT_DIRS.has(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectSourceFiles(full, out);
      continue;
    }
    if (SOURCE_EXTENSIONS.has(path.extname(entry.name))) out.push(full);
  }
}

function readUtilities(css: string): Set<string> {
  const utilities = new Set<string>();
  for (const match of css.matchAll(/@utility\s+([a-z0-9-]+)/g)) utilities.add(match[1]!);
  return utilities;
}

function assertFastDuration(css: string, timing: string): void {
  const declared = /--motion-duration-fast:\s*(\d+)ms/.exec(css)?.[1];
  const constant = MOTION_FAST_DECLARATION.exec(timing)?.[1];
  if (constant === undefined) {
    throw new Error(
      "src/client/components/ui/loading-dots.tsx: no `const MOTION_FAST_MS = <number>;` declaration to pin motion.css against",
    );
  }
  if (declared !== constant) {
    throw new Error(
      `src/styles/motion.css: --motion-duration-fast is ${declared ?? "unset"}, but MOTION_FAST_MS in src/client/components/ui/loading-dots.tsx is ${constant}`,
    );
  }
}

function relative(file: string): string {
  return path.relative(rootDir, file).split(path.sep).join("/");
}

function checkFile(file: string, utilities: Set<string>): string[] {
  const source = fs.readFileSync(file, "utf8");
  const problems: string[] = [];

  for (const match of source.matchAll(MOTION_UTILITY)) {
    const name = match[0];
    if (!utilities.has(name)) {
      problems.push(`unknown motion utility "${name}" — it is not defined in src/styles/motion.css`);
    }
  }

  for (const match of source.matchAll(FOREIGN_DURATION)) {
    problems.push(`"${match[0]}" — take the duration from the tokens in src/styles/motion.css`);
  }
  for (const match of source.matchAll(FOREIGN_EASING)) {
    problems.push(`"${match[0]}" — take the curve from the tokens in src/styles/motion.css`);
  }
  for (const match of source.matchAll(RAW_MILLISECONDS)) {
    problems.push(`raw duration "${match[0]}" — use a motion token instead`);
  }
  for (const match of source.matchAll(RAW_TIME_IN_DECLARATION)) {
    problems.push(`raw duration in "${match[0].trim()}" — use a motion token instead`);
  }
  for (const _match of source.matchAll(RAW_EASING)) {
    problems.push(`raw cubic-bezier() — take the curve from the tokens in src/styles/motion.css`);
  }
  for (const _match of source.matchAll(BLANKET_TRANSITION)) {
    problems.push(`transition-all — use ui-motion, which transitions only paint and transforms`);
  }
  for (const _match of source.matchAll(WILL_CHANGE)) {
    problems.push(`will-change — the compositor promotes what ui-motion animates on its own`);
  }

  return problems.map((problem) => `${relative(file)}: ${problem}`);
}

export function motionGuard(): Plugin {
  let ran = false;
  return {
    name: "modeltide:motion-guard",
    buildStart() {
      if (ran) return;
      if (this.environment?.name != null && this.environment.name !== "client") return;
      ran = true;
      const motionCss = fs.readFileSync(MOTION_CSS, "utf8");
      const motionTiming = fs.readFileSync(MOTION_TIMING, "utf8");
      const utilities = readUtilities(motionCss);
      assertFastDuration(motionCss, motionTiming);
      const files: string[] = [];
      collectSourceFiles(CLIENT_DIR, files);
      const problems = files.flatMap((file) => checkFile(file, utilities));
      if (problems.length > 0) {
        throw new Error(`Motion system violations:\n  ${problems.join("\n  ")}`);
      }
    },
  };
}
