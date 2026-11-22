import { isRecord, text } from "@/server/formats/scalars";
import type {
  AaContestantRow,
  AaDecisionScores,
  AaLeaderboardRow,
  AaOmniscienceBreakdown,
  AaRow,
  LeaderboardScores,
} from "./wire";
import { AA_ROW_GATES } from "./wire";

export function decisionScoresOf(row: AaContestantRow): AaDecisionScores | undefined {
  return isRecord(row.scores) ? (row.scores as AaDecisionScores) : undefined;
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

export function leaderboardScores(row: AaLeaderboardRow): LeaderboardScores | undefined {
  return isRecord(row.scores) ? (row.scores as LeaderboardScores) : undefined;
}

export function isLeaderboardRow(row: Record<string, unknown>): row is Record<string, unknown> & AaLeaderboardRow {
  return AA_ROW_GATES.leaderboardIndex in row;
}

export function creatorOf(row: AaRow): { name: string; color: string } {
  const creator = isRecord(row.creator) ? row.creator : undefined;
  return { name: text(creator?.name), color: text(creator?.color) };
}
