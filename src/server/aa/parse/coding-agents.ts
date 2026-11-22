import { isRecord, numCoerce, textOrNull } from "@/server/formats/scalars";
import { ratioToPercent } from "@/shared/utils";
import { findLongestData } from "@/server/formats/rsc-data";
import { parseRscPayloads } from "@/server/formats/rsc-parser";
import { parseFail, parseOk, type ParseResult } from "@/server/formats/parse-result";
import type { CodingAgentEntry } from "@/shared/types";
import type { AaCodingAgentRow } from "../wire";
import { droppedRows } from "./warnings";

const CODING_AGENT_MARKERS = ["benchmarkRows", "rows"] as const;

type CodingAgentWireEntry = AaCodingAgentRow | string;

export function parseCodingAgentsRows(body: unknown): ParseResult<CodingAgentEntry[]> {
  if (typeof body !== "string" || !body) return parseFail("Coding agents returned an empty body");
  const scanned = parseRscPayloads<CodingAgentWireEntry>(body, CODING_AGENT_MARKERS, (tree, marker) =>
    findLongestData<CodingAgentWireEntry>(tree, marker),
  );
  if (!scanned.ok) return parseFail(`Coding agents parse failed: ${scanned.error}`);

  const entries: CodingAgentEntry[] = [];
  let dropped = 0;
  for (const rows of scanned.data) {
    for (const wire of rows) {
      if (typeof wire === "string") continue;
      const entry = mapEntry(wire);
      if (entry === null) dropped++;
      else entries.push(entry);
    }
  }
  return parseOk(entries, dropped > 0 ? [droppedRows(dropped, "coding-agent rows without an identity or score")] : []);
}

export function mapEntry(entry: AaCodingAgentRow): CodingAgentEntry | null {
  const id = textOrNull(entry.id);
  const agent = textOrNull(entry.agentName);
  const score = ratioToPercent(numCoerce(entry.indexScore));
  if (id == null || agent == null || score == null) return null;

  return {
    id,
    agent,
    creator: isRecord(entry.agentCreator) ? textOrNull(entry.agentCreator.name) : null,
    model: modelOf(entry),
    score,
  };
}

function modelShortName(model: Record<string, unknown>): string | null {
  const release = model.release as { shortName?: unknown; name?: unknown };
  return textOrNull(release.shortName) ?? textOrNull(release.name);
}

function modelOf(entry: AaCodingAgentRow): string | null {
  if (isRecord(entry.model)) return modelShortName(entry.model);
  return isRecord(entry.display) ? textOrNull(entry.display.model) : null;
}
