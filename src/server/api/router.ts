import { buildContext, type AppContext, type Env } from "./context";
import type { ServedPayload } from "@/server/core/served-payload";
import type { QuerySchema, ValidatedQuery } from "./validation";
import type { ApiDomain, DomainPayload, PayloadOf } from "@/shared/contract";
import {
  type CacheDurations,
  type CacheSpec,
  applyApiHeaders,
  ifNoneMatchSatisfied,
  payloadEtag,
  renderCacheSpec,
  renderPartialCacheSpec,
} from "./headers";
import { mapApiError, stripBodyForHead } from "./responses";
import { collectQueryParams, validateApiQuery } from "./query-params";

function applyCacheHeaders(h: Headers, spec: CacheSpec): void {
  h.set("Cache-Control", spec.browser);
  h.set("CDN-Cache-Control", spec.cdn);
}

export interface ApiRouteDef<D extends ApiDomain = ApiDomain, S extends QuerySchema = QuerySchema> {
  readonly domain: D;
  query?: S;
  cache: CacheDurations;
  cacheFor?(payload: DomainPayload<D>): CacheDurations | undefined;
  handler(ctx: AppContext, params: ValidatedQuery<S>): Promise<ServedPayload<PayloadOf<D>>>;
}

export async function handleApiRoute<D extends ApiDomain, S extends QuerySchema>(
  req: Request,
  env: Env,
  url: URL,
  def: ApiRouteDef<D, S>,
  hooks?: { onDetach?: (work: Promise<unknown>) => void },
): Promise<Response> {
  const path = url.pathname;
  try {
    const context = buildContext(env, { callerSignal: req.signal, onDetach: hooks?.onDetach });
    const params = validateApiQuery(collectQueryParams(url), def.query ?? {});
    const answer = await def.handler(context, params as ValidatedQuery<S>);
    const payload = answer.payload;
    const headers = new Headers({ "content-type": "application/json" });
    const durations = def.cacheFor?.(payload) ?? def.cache;
    applyCacheHeaders(headers, payload.partial ? renderPartialCacheSpec(durations) : renderCacheSpec(durations));
    applyApiHeaders(headers);
    const etag = payloadEtag(new Date(answer.producedAt ?? Date.now()).toISOString(), {
      rows: Array.isArray(payload.data) ? payload.data.length : undefined,
      partial: payload.partial,
    });
    headers.set("ETag", etag);
    if (ifNoneMatchSatisfied(req.headers.get("if-none-match"), etag)) {
      headers.delete("content-type");
      return new Response(null, { status: 304, headers });
    }
    if (req.method === "HEAD") return new Response(null, { headers });
    return new Response(answer.body ?? JSON.stringify(payload), { headers });
  } catch (err) {
    const res = mapApiError(err, req.method, path, req.signal.aborted, def.domain);
    return req.method === "HEAD" ? stripBodyForHead(res) : res;
  }
}
