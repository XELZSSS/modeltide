import type { OrMetaEntry } from "@/server/openrouter/wire";
import type { ArtificialAnalysisModel } from "@/shared/types";

type IndexMetaKey = Exclude<keyof OrMetaEntry, "expiresAt">;

type IndexModelKey = Extract<"intelligence_index", keyof ArtificialAnalysisModel>;

export const INDEX_FIELDS: readonly { meta: IndexMetaKey; model: IndexModelKey }[] = [
  { meta: "intelligenceIndex", model: "intelligence_index" },
];
