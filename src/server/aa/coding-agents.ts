import { ONE_HOUR } from "@/shared/config";
import { cacheKeys } from "@/server/cache/keys";
import { MAX_LEADERBOARD_ROWS } from "@/server/formats/limits";
import { byNumberDesc } from "@/server/formats/parse";
import { upstreamEndpoints } from "@/server/upstream/config";
import type { CodingAgentEntry } from "@/shared/types";
import { dedupeBy } from "@/shared/utils";
import { defineAaListSource } from "./fetch";
import { parseCodingAgentsRows } from "./parse/coding-agents";

export const getCodingAgentRankings = defineAaListSource<CodingAgentEntry>({
  key: cacheKeys.codingAgents,
  label: "Coding agents",
  path: upstreamEndpoints.aaCodingAgents,
  ttl: ONE_HOUR,
  cap: MAX_LEADERBOARD_ROWS,
  parse: (body) => parseCodingAgentsRows(body),
  post: (rows) => dedupeBy(rows.sort(byNumberDesc((entry) => entry.score)), (entry) => entry.agent),
});
