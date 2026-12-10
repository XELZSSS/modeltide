import { bool, numCoerce, numCoerceNonNegative, numericLabel, str, strOr } from "@/server/formats/scalars";
import { isoDate } from "@/server/formats/dates";
import type { ModalityKey } from "@/shared/config";
import type {
  ArtificialAnalysisModel,
  ModelEvaluationCost,
  ModelModalities,
  ModelOmniscienceBreakdown,
  ModelPricing,
} from "@/shared/types";
import { creatorOf, MODALITY_WIRES, omniscienceBreakdownOf, type AaOmniscienceBreakdown, type AaRow } from "../wire";
import { compactBenchmarks, compactCodingIndex, ratioAsIs, ratioScore, type RatioWarn } from "./benchmark-scores";

function compactOmniscience(
  omniscienceBreakdown: AaOmniscienceBreakdown | undefined,
  omniscience: number | null,
  hallucinationRate: number | null,
  warn?: RatioWarn,
): ModelOmniscienceBreakdown | null {
  if (omniscienceBreakdown == null && omniscience == null && hallucinationRate == null) return null;
  const hallucination =
    ratioAsIs("omniscienceBreakdown.hallucinationRate", numCoerce(omniscienceBreakdown?.hallucinationRate), warn) ??
    ratioAsIs("omniscienceHallucinationRate", hallucinationRate, warn);
  return {
    total: {
      accuracy: ratioAsIs("omniscienceBreakdown.accuracy", numCoerce(omniscienceBreakdown?.accuracy), warn),
      attempt_rate: ratioAsIs("omniscienceBreakdown.attemptRate", numCoerce(omniscienceBreakdown?.attemptRate), warn),
      hallucination_rate: hallucination,
      omniscience: numCoerce(omniscience),
    },
  };
}

function pickModalities(m: AaRow, prefix: "input" | "output"): ModalityKey[] {
  const picked: ModalityKey[] = [];
  for (const wire of MODALITY_WIRES) {
    const declared = bool(m[wire[prefix]]);
    if (declared === undefined ? wire.key === "text" : declared) picked.push(wire.key);
  }
  return picked;
}

function parametersOf(m: AaRow): number | null {
  const parameters = numCoerce(m.parameters);
  return parameters != null && parameters > 0 ? parameters : null;
}

function pricingOf(m: AaRow): ModelPricing | null {
  const input = numCoerceNonNegative(m.price1mInputTokens);
  const output = numCoerceNonNegative(m.price1mOutputTokens);
  const cacheHit = numCoerceNonNegative(m.cacheHitPrice);
  const cacheWrite = numCoerceNonNegative(m.cacheWritePrice);
  if (input == null && output == null && cacheHit == null && cacheWrite == null) return null;
  return { input, output, cacheHit, cacheWrite };
}

function speedOf(m: AaRow): ArtificialAnalysisModel["speed"] {
  const speed = numCoerce(m.outputSpeed);
  const timeToFirstToken = numCoerce(m.timeToFirstToken);
  const timeToFirstAnswerToken = numCoerce(m.timeToFirstAnswerToken);
  if (speed == null && timeToFirstToken == null && timeToFirstAnswerToken == null) return null;
  return {
    median_output_speed: speed,
    time_to_first_token: timeToFirstToken,
    time_to_first_answer_token: timeToFirstAnswerToken,
  };
}

function evaluationCostsOf(m: AaRow): ModelEvaluationCost[] {
  if (!Array.isArray(m.evaluations)) return [];
  const costs: ModelEvaluationCost[] = [];
  for (const entry of m.evaluations) {
    if (entry === null || typeof entry !== "object") continue;
    const record = entry as Record<string, unknown>;
    const slug = str(record.slug);
    const cost = numCoerceNonNegative(record.weightedCostPerTask);
    if (!slug || cost == null) continue;
    costs.push({ slug, weightedCostPerTask: cost });
  }
  return costs;
}

function modalitiesOf(m: AaRow): ModelModalities {
  return { in: pickModalities(m, "input"), out: pickModalities(m, "output") };
}

export function compact(m: AaRow, warn?: RatioWarn): ArtificialAnalysisModel {
  const creator = creatorOf(m);
  return {
    id: str(m.id) || str(m.slug),
    slug: str(m.pageSlug),
    name: str(m.name),
    short_name: strOr(m.shortName) ?? null,
    model_creators: creator.name
      ? { name: creator.name, color: creator.color || null, logo: creator.logo || null }
      : null,
    is_reasoning: bool(m.isReasoning) ?? false,
    is_open_weights: bool(m.isOpenWeights) ?? false,
    parameters: parametersOf(m),
    size_class: strOr(m.sizeClass) ?? numericLabel(m.sizeClass),
    price_class: strOr(m.priceClass) ?? null,
    evaluation_costs: evaluationCostsOf(m),
    cost_per_task_usd: numCoerceNonNegative(m.costPerTaskUsd),
    time_per_task_s: numCoerceNonNegative(m.timePerTaskS),
    context_window_tokens: numCoerceNonNegative(m.contextWindowTokens),
    intelligence_index: numCoerce(m.intelligenceIndex),
    coding_index: compactCodingIndex(m, warn),
    agentic_index: ratioScore("analystAgent", numCoerce(m.analystAgent), warn),
    benchmarks: compactBenchmarks(m, warn),
    pricing: pricingOf(m),
    speed: speedOf(m),
    modalities: modalitiesOf(m),
    omniscience_breakdown: compactOmniscience(
      omniscienceBreakdownOf(m),
      numCoerce(m.omniscience),
      numCoerce(m.omniscienceHallucinationRate),
      warn,
    ),
    release_date: isoDate(strOr(m.releaseDate)),
  };
}
