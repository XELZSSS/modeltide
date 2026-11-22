import type { ModelPricing } from "./catalog.ts";

type OpenRouterCategory = "coding" | "reasoning" | "general";

export interface OpenRouterRankEntry {
  id: string;
  name: string;
  creator: string;
  category: OpenRouterCategory;
  variant: string | null;
  totalTokens: number;
  promptTokens: number;
  completionTokens: number;
  contextWindow: number | null;
  requestCount: number;
  change: number | null;
  pricing: ModelPricing | null;
  isFree: boolean;
  expiresAt: string | null;
}

export interface OpenSourceModelEntry {
  id: string;
  author: string | null;
  downloads: number;
  likes: number;
  license: string | null;
  task: string | null;
  createdAt: string | null;
  lastModified: string | null;
  tags?: string[];
}

export interface ClosedReleaseEntry {
  id: string;
  model: string;
  provider: string;
  releaseDate: string;
  link: string | null;
}

export interface HallucinationRankingEntry {
  id: string;
  slug: string;
  model: string;
  hallucinationRate: number | null;
  accuracy: number | null;
  attemptRate: number | null;
  omniscienceIndex: number;
}

export type DecisionKind = "llm" | "decisionModel";

export interface DecisionScores {
  omniscienceAccuracy: number | null;
  omniscienceNonHallucinationRate: number | null;
  omniscienceDecisionScore: number | null;
  hleAccuracy: number | null;
  hleNonHallucinationRate: number | null;
  hleDecisionScore: number | null;
  when2callAccuracy: number | null;
  when2callDecisionScore: number | null;
  evalsafeOnetAccuracy: number | null;
  evalsafeOnetDecisionScore: number | null;
  documentDecisionAllPassRate: number | null;
  documentDecisionDecisionScore: number | null;
  invarianceAllPassRate: number | null;
  invarianceSymmetry: number | null;
}

export interface DecisionIndexEntry {
  id: string;
  name: string;
  creator: string;
  kind: DecisionKind;
  index: number;
  costPerTaskUsd: number | null;
  timePerTaskMs: number | null;
  accuracyIndex: number | null;
  brier: number | null;
  host: string | null;
  scores: DecisionScores;
}

export interface CursorBenchEntry {
  id: string;
  model: string;
  rank: number;
  score: number;
  costPerTask: number | null;
  tokensPerTask: number | null;
  stepsPerTask: number | null;
}

export interface CodingAgentEntry {
  id: string;
  agent: string;
  creator: string | null;
  model: string | null;
  score: number;
}
