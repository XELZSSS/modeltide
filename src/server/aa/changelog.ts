import type { AppContext } from "@/server/api/context";
import { served, type ServedPayload } from "@/server/served-payload";
import { parseChangelogModels } from "./parse/changelog";
import type { ChangelogModel } from "./wire";
import { getAaLeaderboardBody } from "./index";
import { requireParsed } from "@/server/pipeline";

export async function getChangelogModels(ctx: AppContext): Promise<ServedPayload<ChangelogModel[]>> {
  const body = await getAaLeaderboardBody(ctx);
  const models = requireParsed(parseChangelogModels(body.payload.data), ctx.log, "aa-changelog");
  ctx.log("info", `[artificial] changelog derived from the cached leaderboard body (models=${models.length})`);
  return served({ data: models, partial: body.payload.partial }, { producedAt: body.producedAt });
}
