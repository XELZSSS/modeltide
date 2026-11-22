import type { QueryClient } from "@tanstack/react-query";
import { CACHE_VERSION, CONTRACT_VERSION } from "@/shared/config/cache-version.gen.ts";
import { API_VERSION_PARAM } from "@/shared/config/api";
import type { SourcePayload } from "@/shared/types";
import { ApiClientError, malformedPayload } from "./error";
import { noteContractSkew } from "./contract-skew";
import { etagFor, rememberEtag } from "./etag";
import { parseErrorResponse, retryAfterSeconds, withTimeout } from "./fetch-support";

const CONTRACT_VERSION_HEADER = "x-contract-version";
const NOT_MODIFIED = 304;

interface QueryCtx {
  signal?: AbortSignal;
  client: QueryClient;
  queryKey: readonly unknown[];
}

function noteContractVersion(res: Response): void {
  const served = res.headers.get(CONTRACT_VERSION_HEADER);
  noteContractSkew(served !== null && served !== CONTRACT_VERSION);
}

function buildApiUrl(path: string): string {
  const [base, query] = path.split("?", 2);
  const params = new URLSearchParams(query);
  params.set(API_VERSION_PARAM, CACHE_VERSION);
  return `${base}?${params.toString()}`;
}

async function apiFetch<T>(
  path: string,
  signal: AbortSignal | undefined,
  previous: SourcePayload<T> | undefined,
): Promise<SourcePayload<T>> {
  const url = buildApiUrl(path);
  const etag = previous === undefined ? undefined : etagFor(url);
  const headers: Record<string, string> = { accept: "application/json" };
  if (etag !== undefined) headers["if-none-match"] = etag;
  const merged = withTimeout(signal);
  try {
    let res: Response;
    try {
      res = await fetch(url, { headers, signal: merged.signal });
    } catch (err) {
      if (err instanceof TypeError) throw new ApiClientError(err.message, "network");
      throw err;
    }
    noteContractVersion(res);
    if (res.status === NOT_MODIFIED && previous !== undefined) return previous;
    if (!res.ok) {
      const failure = await parseErrorResponse(res);
      throw new ApiClientError(failure.message, failure.kind, {
        status: res.status,
        source: failure.source,
        upstreamStatus: failure.upstreamStatus,
        retryAfterS: retryAfterSeconds(res.headers.get("retry-after")),
      });
    }
    const ct = res.headers.get("content-type") ?? "";
    if (!ct.includes("application/json")) {
      throw malformedPayload(`Expected JSON but got ${ct || "unknown content-type"}`);
    }
    const body = await res.json();
    if (body == null || typeof body !== "object" || !("data" in body)) {
      throw malformedPayload("Malformed payload: missing data field");
    }
    rememberEtag(url, res.headers.get("etag"));
    return body as SourcePayload<T>;
  } finally {
    merged.dispose();
  }
}

export const fetcher =
  <T>(path: string) =>
  ({ signal, client, queryKey }: QueryCtx) =>
    apiFetch<T>(path, signal, client.getQueryData<SourcePayload<T>>(queryKey));
