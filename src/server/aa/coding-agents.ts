import { byNumberDesc } from "@/server/formats/ordering";
import type { AppContext } from "@/server/api/context";
import { ONE_HOUR } from "@/shared/config";
import { cacheKeys } from "@/server/cache/keys";
import { upstreamConfig, upstreamEndpoints } from "@/server/upstream/upstream";
import { MAX_LEADERBOARD_ROWS } from "@/server/formats/limits";
import type { CodingAgentEntry } from "@/shared/types";
import { dedupeBy } from "@/shared/utils";

import { parseCodingAgentsRows } from "./parse/coding-agents";
import { defineSource, requireParsed, requireRows } from "@/server/pipeline";

export const getCodingAgentRankings = defineSource<string, CodingAgentEntry[]>({
  key: cacheKeys.codingAgents,
  ttl: ONE_HOUR,
  label: "Coding agents",
  served: true,
  fetch: (ctx: AppContext) => ctx.http.getRsc(upstreamConfig.artificialAnalysis, upstreamEndpoints.aaCodingAgents),
  parse: (body, ctx) => {
    const parsed = parseCodingAgentsRows(body);
    const mapped = requireRows(
      requireParsed(parsed, ctx.log, "coding-agents"),
      "Coding agents",
      "rows",
      `kept=0, body=${body.length}B`,
    );
    return dedupeBy(mapped.sort(byNumberDesc((entry) => entry.score)), (entry) => entry.agent);
  },
  cap: MAX_LEADERBOARD_ROWS,
});
