import type { AppContext } from "./api/context";
import { ttlFor } from "@/shared/config";
import type { SourcePayload } from "@/shared/types";
import type { ParseResult } from "./formats/parse-result";
import { UpstreamError, zeroUpstream } from "./api/errors";
import type { Logger } from "./api/logger";
import type { CacheScope } from "./cache/types";
import { degraded, served, type ServedPayload } from "./served-payload";

export function requireParsed<T>(result: ParseResult<T>, log: Logger, label: string): T {
  if (!result.ok) throw new UpstreamError(result.error);
  if (result.warnings.length > 0) log("warn", `[${label}] ${result.warnings.join("; ")}`);
  return result.data;
}

export function requireRows<T>(rows: T[], label: string, unit: string, detail?: string): T[] {
  if (rows.length === 0) throw zeroUpstream(label, unit, detail);
  return rows;
}

export function requireArrayBody<T = unknown>(url: string, body: unknown, label: string): T[] {
  if (!Array.isArray(body)) throw zeroUpstream(label, "rows", `non-array body from ${url}`);
  if (body.length === 0) throw zeroUpstream(label, "rows", `empty body from ${url}`);
  return body as T[];
}

interface PartialVerdict {
  partial: boolean;
  ttl?: number;
  log?: Record<string, unknown>;
}

interface SourceSpec<P, TRaw, TData> {
  ttl: number;
  scope?: CacheScope;
  label: string;
  served?: boolean;
  fetch: (ctx: AppContext, params: P) => Promise<TRaw>;
  parse: (raw: TRaw, ctx: AppContext, params: P) => TData;
  cap?: number;
  partialWhen?: (stats: { raw: TRaw }) => PartialVerdict;
}

export type FixedSource<T> = (ctx: AppContext) => Promise<ServedPayload<T>>;

type ParamSource<P, T> = (ctx: AppContext, params: P) => Promise<ServedPayload<T>>;

export function defineParamSource<P, TRaw, TData>(
  keyOf: (params: P) => string,
  spec: SourceSpec<P, TRaw, TData>,
): ParamSource<P, TData> {
  return (ctx, params) => {
    const refreshCtx = ctx.refreshContext ?? ctx;
    return ctx.cache
      .withTtlResult<SourcePayload<TData>>(
        keyOf(params),
        spec.ttl,
        async () => {
          const raw = await spec.fetch(refreshCtx, params);
          let data = spec.parse(raw, refreshCtx, params);
          let truncated = false;
          if (spec.cap != null && Array.isArray(data) && data.length > spec.cap) {
            truncated = true;
            refreshCtx.log("warn", `[${spec.label}] oversized payload (${data.length}), truncating to ${spec.cap}`);
            data = data.slice(0, spec.cap) as TData;
          }
          const verdict = spec.partialWhen?.({ raw });
          if (verdict?.log) refreshCtx.log("warn", `[${spec.label}] partial`, verdict.log);
          const partial = truncated || verdict?.partial === true;
          return {
            data: { data, partial },
            ttl: verdict?.ttl ?? ttlFor(partial, spec.ttl),
          };
        },
        { ...spec.scope, serveBody: spec.served === true },
      )
      .then(({ value, degraded: isDegraded, body, producedAt }) =>
        isDegraded ? degraded<TData>(value, producedAt) : served<TData>(value, { body, producedAt }),
      );
  };
}

export function defineSource<TRaw, TData>(spec: SourceSpec<void, TRaw, TData> & { key: string }): FixedSource<TData> {
  const run = defineParamSource<void, TRaw, TData>(() => spec.key, spec);
  return (ctx) => run(ctx, undefined);
}

export interface PartialData<T> {
  readonly data: T;
  readonly partial: boolean;
}

export function definePartialSource<T>(spec: {
  key: string;
  ttl: number;
  label: string;
  served?: boolean;
  cap?: number;
  fetch: (ctx: AppContext) => Promise<PartialData<T>>;
}): FixedSource<T> {
  return defineSource<PartialData<T>, T>({
    ...spec,
    parse: (raw) => raw.data,
    partialWhen: ({ raw }) => ({ partial: raw.partial }),
  });
}
