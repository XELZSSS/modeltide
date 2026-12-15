import fs from "node:fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";

export const rootDir = path.dirname(fileURLToPath(import.meta.url));

export const srcAlias: Record<string, string> = {
  "@": path.resolve(rootDir, "src"),
};

export function aliasFileUrl(request: string, label: string): string {
  const base = path.join(rootDir, "src", request.slice(2));
  for (const candidate of [base, `${base}.ts`, path.join(base, "index.ts")]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return pathToFileURL(candidate).href;
  }
  throw new Error(`${label}: "${request}" has no target under src/ (tried ${base}, ${base}.ts, ${base}/index.ts)`);
}
