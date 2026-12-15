import type { TFunction } from "@/shared/i18n";
import type { ArtificialAnalysisModel, ModelPricing, OpenSourceModelEntry } from "@/shared/types";

export const t = ((key: string) => key) as unknown as TFunction;

export function aaModel(fields: Partial<ArtificialAnalysisModel> = {}): ArtificialAnalysisModel {
  return {
    id: "model-a",
    slug: "model-a",
    name: "Model A",
    short_name: null,
    model_creators: null,
    intelligence_index: null,
    is_reasoning: false,
    release_date: null,
    is_open_weights: false,
    parameters: null,
    size_class: null,
    price_class: null,
    evaluation_costs: [],
    context_window_tokens: null,
    cost_per_task_usd: null,
    time_per_task_s: null,
    coding_index: null,
    agentic_index: null,
    benchmarks: {},
    pricing: null,
    speed: null,
    modalities: { in: ["text"], out: ["text"] },
    omniscience_breakdown: null,
    ...fields,
  };
}

export function modelPricing(fields: Partial<ModelPricing> = {}): ModelPricing {
  return { input: 1, output: 4, cacheHit: 0.25, cacheWrite: 1.25, ...fields };
}

export function openSourceRow(fields: Partial<OpenSourceModelEntry> = {}): OpenSourceModelEntry {
  return {
    id: "org/model",
    author: "org",
    downloads: 0,
    likes: 0,
    license: null,
    task: null,
    createdAt: null,
    lastModified: null,
    tags: [],
    ...fields,
  };
}

export function aaLeaderboardRow(fields: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: "claude-opus-5-5-high-id",
    release: { slug: "claude-opus-5-5", name: "Claude Opus 5.5" },
    name: "Claude Opus 5.5 (High)",
    shortName: "Opus 5.5 (high)",
    deprecated: false,
    isReasoning: true,
    isOpenWeights: false,
    parameters: 32,
    modelCreatorName: "Anthropic",
    modelCreatorColor: "#cc785c",
    intelligenceIndex: 57.6,
    omniscience: 46.4,
    price1mInputTokens: 4,
    price1mOutputTokens: 20,
    cacheHitPrice: 0.2,
    cacheWritePrice: 5,
    outputSpeed: 146.5,
    timeToFirstToken: 3.2,
    timeToFirstAnswerToken: 8.4,
    scores: {
      "terminalbench-2-1": 0.6,
      "terminalbench-4-0": 0.55,
      frontierphysics: 0.45,
      "gpqa-diamond": 0.83,
      "gdpval-aa-normalized": 1586.76,
      "aa-analyst-agent": 0.72,
      "omniscience-accuracy": 0.66,
      "omniscience-non-hallucination": 0.414,
    },
    ...fields,
  };
}

export function emptyHomeLists() {
  return {
    codingAgents: [],
    opensource: [],
    openSourceTasks: [],
    intelligence: [],
    coding: [],
    usage: [],
    decision: [],
    providers: [],
    hallucinations: [],
  };
}

export const okLeg = <T>(label: string, value: T) => ({ label, run: async () => value });

export const failingLeg = (label: string, reason: unknown) => ({
  label,
  run: async () => {
    throw reason;
  },
});
