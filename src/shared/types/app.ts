import type { CodingAgentEntry, OpenSourceModelEntry } from "./rankings.ts";

export type ThemeMode = "system" | "light" | "dark";

export const THEME_MODES = ["system", "light", "dark"] as const;

export type ModelSource = "aa" | "or" | "os" | "hall" | "decision";

export type HomeOpenSourceEntry = Pick<OpenSourceModelEntry, "id" | "downloads" | "task">;

export interface HomeChartPoint {
  id: string;
  name: string;
  score: number;
}

export interface HomeProviderSpeed {
  name: string | null;
  color: string;
  avgSpeed: number;
}

export interface HomeHallucinationPoint {
  name: string;
  accuracy: number;
}

export interface HomeUsagePoint {
  id: string;
  name: string;
  totalTokens: number;
}

export interface HomeDecisionPoint {
  id: string;
  name: string;
  index: number;
}

export interface TaskSlice {
  key: string;
  total: number;
}

export interface HomeDashboardData {
  opensource: HomeOpenSourceEntry[];
  openSourceTasks: TaskSlice[];
  codingAgents: CodingAgentEntry[];
  intelligence: HomeChartPoint[];
  coding: HomeChartPoint[];
  usage: HomeUsagePoint[];
  decision: HomeDecisionPoint[];
  providers: HomeProviderSpeed[];
  hallucinations: HomeHallucinationPoint[];
}
