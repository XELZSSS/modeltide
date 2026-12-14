import { MODALITY_KEYS, type ModalityKey } from "@/shared/config";
import type { BenchmarkWireName, LeaderboardScoreKey } from "./parse/benchmark-fields";
import { isRecord, text } from "@/server/formats/scalars";

export const AA_SCORE_FIELDS = {
  analystAgent: "aa-analyst-agent",
  omniscienceAccuracy: "omniscience-accuracy",
  omniscienceNonHallucination: "omniscience-non-hallucination",
} as const;

type LeaderboardScoreField = (typeof AA_SCORE_FIELDS)[keyof typeof AA_SCORE_FIELDS] | LeaderboardScoreKey;

export type LeaderboardScores = Partial<Record<LeaderboardScoreField, unknown>>;

export interface AaLeaderboardRow {
  id?: unknown;
  release?: unknown;
  name?: unknown;
  shortName?: unknown;
  parameters?: unknown;
  deprecated?: unknown;
  isReasoning?: unknown;
  isOpenWeights?: unknown;
  modelCreatorName?: unknown;
  modelCreatorColor?: unknown;
  modelCreatorLogo?: unknown;
  priceClass?: unknown;
  intelligenceIndex?: unknown;
  intelligenceIndexCostPerTask?: unknown;
  intelligenceIndexCost?: unknown;
  intelligenceIndexTimePerTask?: unknown;
  omniscience?: unknown;
  price1mInputTokens?: unknown;
  price1mOutputTokens?: unknown;
  cacheHitPrice?: unknown;
  cacheWritePrice?: unknown;
  outputSpeed?: unknown;
  timeToFirstToken?: unknown;
  timeToFirstAnswerToken?: unknown;
  contextWindowTokens?: unknown;
  scores?: unknown;
}

export interface AaContestantRow {
  contestantSlug?: unknown;
  name?: unknown;
  creatorName?: unknown;
  kind?: unknown;
  indexScore?: unknown;
  costPerTaskUsd?: unknown;
  timePerTaskMs?: unknown;
  accuracyIndexScore?: unknown;
  brier?: unknown;
  hostName?: unknown;
  scores?: unknown;
}

export interface AaCodingAgentRow {
  id?: unknown;
  agentName?: unknown;
  model?: unknown;
  agentCreator?: unknown;
  display?: unknown;
  indexScore?: unknown;
}

export interface AaChangelogRow {
  id?: unknown;
  name?: unknown;
  release?: unknown;
  deprecated?: unknown;
}

export interface AaModelRelease {
  slug?: unknown;
  name?: unknown;
}

const AA_ROW_GATES = {
  leaderboardIndex: "intelligenceIndex" satisfies keyof AaLeaderboardRow,
} as const;

export interface AaDecisionScores {
  omniscienceAccuracy?: unknown;
  omniscienceNonHallucinationRate?: unknown;
  omniscienceDecisionScore?: unknown;
  hleAccuracy?: unknown;
  hleNonHallucinationRate?: unknown;
  hleDecisionScore?: unknown;
  when2callAccuracy?: unknown;
  when2callDecisionScore?: unknown;
  evalsafeOnetAccuracy?: unknown;
  evalsafeOnetDecisionScore?: unknown;
  documentDecisionAllPassRate?: unknown;
  documentDecisionDecisionScore?: unknown;
  invarianceAllPassRate?: unknown;
  invarianceSymmetry?: unknown;
}

export interface ChangelogModel {
  slug: string;
  name: string;
  releaseSlug: string;
  releaseName: string;
  releaseDate: string;
  creatorName: string;
}

export interface AaOmniscienceBreakdown {
  accuracy?: unknown;
  attemptRate?: unknown;
  hallucinationRate?: unknown;
}

type ModalityWireName = `${"input" | "output"}Modality${Capitalize<ModalityKey>}`;

export const MODALITY_WIRES: readonly {
  readonly key: ModalityKey;
  readonly input: ModalityWireName;
  readonly output: ModalityWireName;
}[] = MODALITY_KEYS.map((key) => ({
  key,
  input: modalityWireName("input", key),
  output: modalityWireName("output", key),
}));

function modalityWireName(direction: "input" | "output", key: ModalityKey): ModalityWireName {
  const suffix = key.charAt(0).toUpperCase() + key.slice(1).toLowerCase();
  return `${direction}Modality${suffix}` as ModalityWireName;
}

export const MODALITY_WIRE_NAMES: readonly ModalityWireName[] = MODALITY_WIRES.flatMap((wire) => [
  wire.input,
  wire.output,
]);

export const OMNISCIENCE_MODALITY_WIRE_NAMES: readonly ModalityWireName[] = [
  "inputModalityImage",
  "inputModalitySpeech",
  "inputModalityVideo",
];

const AA_FIELD_ALIASES: Record<string, readonly string[]> = {
  itbenchSre: ["itbenchSre", "itBenchSre"],
  "vials-aa": ["vials-aa", "vials"],
};

interface AaRowFields {
  id?: unknown;
  slug?: unknown;
  name?: unknown;
  shortName?: unknown;
  creator?: unknown;
  intelligenceIndex?: unknown;
  analystAgent?: unknown;
  isReasoning?: unknown;
  isOpenWeights?: unknown;
  releaseDate?: unknown;
  parameters?: unknown;
  sizeClass?: unknown;
  contextWindowTokens?: unknown;
  price1mInputTokens?: unknown;
  price1mOutputTokens?: unknown;
  cacheHitPrice?: unknown;
  cacheWritePrice?: unknown;
  outputSpeed?: unknown;
  timeToFirstToken?: unknown;
  timeToFirstAnswerToken?: unknown;
  intelligenceIndexCostPerTask?: unknown;
  costPerTaskUsd?: unknown;
  timePerTaskS?: unknown;
  pageSlug?: unknown;
  priceClass?: unknown;
  evaluations?: unknown;
  omniscience?: unknown;
  omniscienceBreakdown?: unknown;
  omniscienceHallucinationRate?: unknown;
  release?: unknown;
  accuracy?: unknown;
  attemptRate?: unknown;
  hallucinationRate?: unknown;
}

type AaRowTableFields = Partial<Record<BenchmarkWireName, unknown>> & Partial<Record<ModalityWireName, unknown>>;

export type AaRow = AaRowFields & AaRowTableFields;

export function presentField(row: AaRow, field: string): string | undefined {
  const aliases = AA_FIELD_ALIASES[field];
  if (aliases === undefined) return field in row ? field : undefined;
  return aliases.find((alias) => alias in row);
}

export function fieldValue(row: AaRow, field: string): unknown {
  const key = presentField(row, field);
  return key === undefined ? undefined : (row as Record<string, unknown>)[key];
}

export function setField(row: AaRow, field: string, value: unknown): void {
  (row as Record<string, unknown>)[field] = value;
}

export function copyField(from: AaRow, to: AaRow, field: string): void {
  const key = presentField(from, field);
  if (key !== undefined) setField(to, field, (from as Record<string, unknown>)[key]);
}

export function scoresOf<T>(row: { scores?: unknown }): T | undefined {
  return isRecord(row.scores) ? (row.scores as T) : undefined;
}

export function omniscienceBreakdownOf(row: AaRow): AaOmniscienceBreakdown | undefined {
  return isRecord(row.omniscienceBreakdown) ? (row.omniscienceBreakdown as AaOmniscienceBreakdown) : undefined;
}

export function overlayBreakdown(target: AaOmniscienceBreakdown, patch: AaOmniscienceBreakdown): void {
  const into = target as Record<string, unknown>;
  for (const [key, value] of Object.entries(patch)) {
    if (value === null || value === undefined || value === "") continue;
    into[key] = value;
  }
}

export function isLeaderboardRow(row: Record<string, unknown>): row is Record<string, unknown> & AaLeaderboardRow {
  return AA_ROW_GATES.leaderboardIndex in row;
}

export function creatorOf(row: AaRow): { name: string; color: string; logo: string } {
  const creator = isRecord(row.creator) ? row.creator : undefined;
  return { name: text(creator?.name), color: text(creator?.color), logo: text(creator?.logo) };
}
