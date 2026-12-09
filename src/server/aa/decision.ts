import { ONE_HOUR } from "@/shared/config";
import { cacheKeys } from "@/server/cache/keys";
import { MAX_LEADERBOARD_ROWS } from "@/server/formats/limits";
import { byNumberDesc } from "@/server/formats/parse";
import { upstreamEndpoints } from "@/server/upstream/config";
import type { DecisionIndexEntry } from "@/shared/types";
import { defineAaListSource } from "./fetch";
import { parseDecisionRows } from "./parse/decision";

export const getDecisionIndex = defineAaListSource<DecisionIndexEntry>({
  key: cacheKeys.decisionIndex,
  label: "Decision index",
  path: upstreamEndpoints.aaDecisionIndex,
  ttl: ONE_HOUR,
  cap: MAX_LEADERBOARD_ROWS,
  parse: (body) => parseDecisionRows(body),
  post: (rows) => rows.sort(byNumberDesc((row) => row.index)),
});
