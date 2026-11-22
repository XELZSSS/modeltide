import { ONE_HOUR } from "@/shared/config";
import { cacheKeys } from "@/server/cache/keys";
import { MAX_LEADERBOARD_ROWS } from "@/server/formats/limits";
import { byNumberDesc } from "@/server/formats/ordering";
import { defineSource, requireParsed, requireRows } from "@/server/pipeline";
import { upstreamConfig, upstreamEndpoints } from "@/server/upstream/upstream";
import type { DecisionIndexEntry } from "@/shared/types";

import { parseDecisionRows } from "./parse/decision";

export const getDecisionIndex = defineSource<string, DecisionIndexEntry[]>({
  key: cacheKeys.decisionIndex,
  ttl: ONE_HOUR,
  label: "Decision index",
  served: true,
  fetch: (ctx) => ctx.http.getRsc(upstreamConfig.artificialAnalysis, upstreamEndpoints.aaDecisionIndex),
  parse: (body, ctx) => {
    const rows = requireRows(
      requireParsed(parseDecisionRows(body), ctx.log, "decision-index"),
      "Decision index",
      "rows",
      `body=${body.length}B`,
    );
    return rows.sort(byNumberDesc((row) => row.index));
  },
  cap: MAX_LEADERBOARD_ROWS,
});
