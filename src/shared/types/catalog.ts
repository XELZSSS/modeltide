import type { ModalityKey } from "../config/ui.ts";
import type { BenchmarkKey } from "./benchmark.ts";

interface ModelCreators {
  name: string;
  color: string | null;
  logo: string | null;
}

export interface ModelEvaluationCost {
  slug: string;
  weightedCostPerTask: number;
}

export interface ModelPricing {
  input: number | null;
  output: number | null;
  cacheHit: number | null;
  cacheWrite: number | null;
}

interface ModelSpeed {
  median_output_speed: number | null;
  time_to_first_token: number | null;
  time_to_first_answer_token: number | null;
}

interface ModelOmniscienceTotal {
  accuracy: number | null;
  attempt_rate: number | null;
  hallucination_rate: number | null;
  omniscience: number | null;
}

export interface ModelOmniscienceBreakdown {
  total: ModelOmniscienceTotal;
}

export interface ModelModalities {
  in: ModalityKey[];
  out: ModalityKey[];
}

export interface ArtificialAnalysisModel {
  id: string;
  slug: string;
  name: string;
  short_name: string | null;
  model_creators: ModelCreators | null;
  intelligence_index: number | null;
  is_reasoning: boolean;
  release_date: string | null;
  is_open_weights: boolean;
  parameters: number | null;
  size_class: string | null;
  price_class: string | null;
  evaluation_costs: ModelEvaluationCost[];
  cost_per_task_usd: number | null;
  time_per_task_s: number | null;
  context_window_tokens: number | null;
  coding_index: number | null;
  agentic_index: number | null;
  benchmarks: Partial<Record<BenchmarkKey, number | null>>;
  pricing: ModelPricing | null;
  speed: ModelSpeed | null;
  modalities: ModelModalities;
  omniscience_breakdown: ModelOmniscienceBreakdown | null;
}
