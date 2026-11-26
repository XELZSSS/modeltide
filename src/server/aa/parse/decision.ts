import { numCoerce, text, textOrNull } from "@/server/formats/scalars";
import { findLongestData } from "@/server/formats/rsc-data";

import { parseRscRows } from "@/server/formats/rsc-parser";
import type { ParseResult } from "@/server/formats/parse";
import type { DecisionIndexEntry, DecisionKind, DecisionScores } from "@/shared/types";
import { scoresOf, type AaContestantRow, type AaDecisionScores } from "../wire";

const DECISION_KINDS = ["llm", "decisionModel"] as const satisfies readonly DecisionKind[];

function kindOf(raw: string): DecisionKind | null {
  return DECISION_KINDS.find((kind) => kind === raw) ?? null;
}

function decisionScores(raw: AaDecisionScores | undefined): DecisionScores {
  return {
    omniscienceAccuracy: numCoerce(raw?.omniscienceAccuracy),
    omniscienceNonHallucinationRate: numCoerce(raw?.omniscienceNonHallucinationRate),
    omniscienceDecisionScore: numCoerce(raw?.omniscienceDecisionScore),
    hleAccuracy: numCoerce(raw?.hleAccuracy),
    hleNonHallucinationRate: numCoerce(raw?.hleNonHallucinationRate),
    hleDecisionScore: numCoerce(raw?.hleDecisionScore),
    when2callAccuracy: numCoerce(raw?.when2callAccuracy),
    when2callDecisionScore: numCoerce(raw?.when2callDecisionScore),
    evalsafeOnetAccuracy: numCoerce(raw?.evalsafeOnetAccuracy),
    evalsafeOnetDecisionScore: numCoerce(raw?.evalsafeOnetDecisionScore),
    documentDecisionAllPassRate: numCoerce(raw?.documentDecisionAllPassRate),
    documentDecisionDecisionScore: numCoerce(raw?.documentDecisionDecisionScore),
    invarianceAllPassRate: numCoerce(raw?.invarianceAllPassRate),
    invarianceSymmetry: numCoerce(raw?.invarianceSymmetry),
  };
}

function mapContestant(raw: AaContestantRow): DecisionIndexEntry | null {
  const id = text(raw.contestantSlug);
  const name = text(raw.name);
  const kind = kindOf(text(raw.kind));
  const index = numCoerce(raw.indexScore);
  if (!id || !name || kind === null || index == null) return null;
  return {
    id,
    name,
    creator: text(raw.creatorName),
    kind,
    index,
    costPerTaskUsd: numCoerce(raw.costPerTaskUsd),
    timePerTaskMs: numCoerce(raw.timePerTaskMs),
    accuracyIndex: numCoerce(raw.accuracyIndexScore),
    brier: numCoerce(raw.brier),
    host: textOrNull(raw.hostName),
    scores: decisionScores(scoresOf<AaDecisionScores>(raw)),
  };
}

export function parseDecisionRows(body: unknown): ParseResult<DecisionIndexEntry[]> {
  return parseRscRows<DecisionIndexEntry>(body, {
    label: "Decision index",
    marker: "contestants",
    find: findLongestData,
    map: (row) => mapContestant(row),
    what: "decision rows without a usable identity, kind or index",
  });
}
