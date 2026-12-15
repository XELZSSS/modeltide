import type { AppContext } from "@/server/api/context";
import { UpstreamError } from "@/server/api/errors";
import { fanOut } from "@/server/core/fan-out";
import { requireParsed } from "@/server/core/pipeline";
import { served, type ServedPayload } from "@/server/core/served-payload";
import { getAaLeaderboardBody, modelsEnrichSource, omniscienceEnrichSource } from "./source";
import { parseChangelogModels } from "./parse/changelog";
import { collectReleaseIndex } from "./parse/release-index";
import type { ChangelogModel } from "./wire";

export async function getChangelogModels(ctx: AppContext): Promise<ServedPayload<ChangelogModel[]>> {
  const { values } = await fanOut(
    ctx,
    [
      { label: "leaderboard-body", run: () => getAaLeaderboardBody(ctx) },
      { label: "models-enrich", run: () => modelsEnrichSource(ctx) },
      { label: "omniscience-enrich", run: () => omniscienceEnrichSource(ctx) },
    ] as const,
    { tag: "artificial-changelog" },
  );
  const [body, modelsEnrich, omniscienceEnrich] = values;
  if (body == null) {
    throw new UpstreamError("Artificial Analysis: leaderboard fetch failed", { retryable: true });
  }
  const releases = collectReleaseIndex([
    ...(modelsEnrich?.payload.data ?? []),
    ...(omniscienceEnrich?.payload.data ?? []),
  ]);
  const models = requireParsed(parseChangelogModels(body.payload.data, releases), ctx.log, "aa-changelog");
  const partial =
    body.payload.partial ||
    modelsEnrich == null ||
    modelsEnrich.payload.partial ||
    omniscienceEnrich == null ||
    omniscienceEnrich.payload.partial;
  ctx.log(
    "info",
    `[artificial] changelog derived from enrichment release dates (models=${models.length}, releases=${releases.size})`,
  );
  return served({ data: models, partial }, { producedAt: body.producedAt });
}
