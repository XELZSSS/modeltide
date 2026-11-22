import path from "node:path";
import type { Plugin } from "vite";
import { errMsg } from "../src/shared/utils/text.ts";
import { rootDir } from "../vite.shared.ts";
import { checkConsistency, GUARD_WATCHES } from "./guards/index.ts";

export function consistencyGuard(): Plugin {
  let ranBuild = false;
  return {
    name: "modeltide:consistency",
    buildStart() {
      if (ranBuild) return;
      if (this.environment?.name != null && this.environment.name !== "client") return;
      ranBuild = true;
      checkConsistency(rootDir);
    },
    configureServer(server) {
      server.watcher.on("all", (_event, file) => {
        const rel = path.relative(rootDir, file).replaceAll("\\", "/");
        if (!GUARD_WATCHES.files.has(rel) && !GUARD_WATCHES.prefixes.some((prefix) => rel.startsWith(prefix))) return;
        try {
          checkConsistency(rootDir);
        } catch (err) {
          server.config.logger.error(`[consistency] ${errMsg(err)}`);
        }
      });
    },
  };
}
