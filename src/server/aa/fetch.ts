import type { AppContext } from "@/server/api/context";
import { upstreamConfig } from "@/server/upstream/config";
import { UpstreamError } from "@/server/api/errors";
import { parseRscPayload } from "@/server/formats/rsc-parser";
import { defineSource, requireParsed, requireRows, type FixedSource } from "@/server/core/pipeline";
import type { ParseResult } from "@/server/formats/parse";
import { SLOW_TTL_MS } from "@/shared/config";
import { presentField, type AaRow } from "./wire";
import { extractEvaluations, projectFields } from "./parse/enrich-fields";
import { findLongestData } from "@/server/formats/rsc-data";
import { AA_FLIGHT_MARKERS } from "./markers";

export function fetchAaRsc(ctx: AppContext, path: string): Promise<string> {
  return ctx.http.getRsc(upstreamConfig.artificialAnalysis, path);
}

interface EnrichSpec {
  key: string;
  label: string;
  path: string;
  fields: readonly (keyof AaRow)[];
  flatten?: (row: AaRow) => AaRow;
  consumed?: readonly (keyof AaRow)[];
}
const ENRICH_MARKER = AA_FLIGHT_MARKERS.models;
const extractEnrichRows = (tree: unknown): AaRow[] | null => findLongestData<AaRow>(tree, ENRICH_MARKER);

function parseEnrich(spec: EnrichSpec, body: string): AaRow[] {
  const parsed = parseRscPayload<AaRow>(body, ENRICH_MARKER, extractEnrichRows);
  if (!parsed.ok) {
    throw new UpstreamError(`${spec.label} enrichment parse failed: ${parsed.error}`, { retryable: true });
  }
  const flatten = spec.flatten ?? extractEvaluations;
  const rows = parsed.data.map(flatten).map(projectFields(spec.fields));
  return rows.map(keyByModelId);
}

function keyByModelId(row: AaRow): AaRow {
  const pageSlug = row.slug;
  row.slug = row.id;
  row.pageSlug = pageSlug;
  return row;
}

function missingFields(rows: readonly AaRow[], fields: readonly (keyof AaRow)[]): readonly string[] {
  const seen = new Set<string>();
  for (const row of rows) {
    for (const field of fields) {
      if (seen.has(field)) continue;
      if (presentField(row, field) !== undefined) seen.add(field);
    }
    if (seen.size === fields.length) return [];
  }
  return fields.filter((field) => !seen.has(field));
}

interface AaListSpec<T> {
  key: string;
  label: string;
  path: string;
  ttl: number;
  cap?: number;
  parse: (body: string) => ParseResult<T[]>;
  post?: (rows: T[]) => T[];
}

export function defineAaListSource<T>(spec: AaListSpec<T>): FixedSource<T[]> {
  return defineSource<string, T[]>({
    key: spec.key,
    ttl: spec.ttl,
    label: spec.label,
    served: true,
    cap: spec.cap,
    fetch: (ctx) => fetchAaRsc(ctx, spec.path),
    parse: (body, ctx) => {
      const rows = requireRows(
        requireParsed(spec.parse(body), ctx.log, spec.label),
        spec.label,
        "rows",
        `body=${body.length}B`,
      );
      return spec.post ? spec.post(rows) : rows;
    },
  });
}

export function defineEnrichSource(spec: EnrichSpec): FixedSource<AaRow[]> {
  return defineSource<string, AaRow[]>({
    key: spec.key,
    ttl: SLOW_TTL_MS,
    label: spec.label,
    fetch: (ctx) => fetchAaRsc(ctx, spec.path),
    parse: (body, ctx) => {
      const rows = parseEnrich(spec, body);
      const consumed = new Set<string>(spec.consumed ?? []);
      const missing = missingFields(
        rows,
        spec.fields.filter((field) => !consumed.has(field)),
      );
      if (missing.length > 0 && rows.length > 0) {
        ctx.log(
          "warn",
          `[artificial] ${spec.label} enrich omitted ${missing.length} expected field(s): ${missing.join(", ")}`,
        );
      }
      return rows;
    },
  });
}
