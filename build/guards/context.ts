import fs from "node:fs";
import path from "node:path";

export interface GuardContext {
  readonly rootDir: string;
  readText(rel: string): string;
}

export function createGuardContext(rootDir: string): GuardContext {
  const cache = new Map<string, string>();
  return {
    rootDir,
    readText(rel) {
      const cached = cache.get(rel);
      if (cached !== undefined) return cached;
      const text = fs.readFileSync(path.join(rootDir, rel), "utf8");
      cache.set(rel, text);
      return text;
    },
  };
}

export interface GuardRule {
  readonly id: string;
  readonly watches: readonly string[];
  readonly watchesPrefix?: string;
  run(ctx: GuardContext): void;
}

export function listDir(rootDir: string, rel: string): fs.Dirent[] {
  return fs.readdirSync(path.join(rootDir, rel), { withFileTypes: true });
}

export function listDirRecursive(rootDir: string, rel: string): string[] {
  return fs.readdirSync(path.join(rootDir, rel), { recursive: true }).map(String);
}
