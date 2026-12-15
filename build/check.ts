import { registerHooks } from "node:module";
import path from "node:path";
import { aliasFileUrl } from "../vite.shared.ts";

const rootDir = path.resolve(import.meta.dirname, "..");

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (!specifier.startsWith("@/")) return nextResolve(specifier, context);
    return { url: aliasFileUrl(specifier, "build/check.ts"), shortCircuit: true };
  },
});

const { checkConsistency } = await import("./guards/index.ts");

checkConsistency(rootDir);
console.log("[consistency] all rules pass");
