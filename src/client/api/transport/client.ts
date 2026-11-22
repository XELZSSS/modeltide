import type { QueryClient } from "@tanstack/query-core";
import { ref } from "vue";
import { LruCache } from "@/client/utils/lru";
import { CACHE_VERSION, CONTRACT_VERSION } from "@/shared/config/cache-version.gen.ts";
import { API_VERSION_PARAM, type ApiDomain } from "@/shared/config/api";
import type { SourcePayload } from "@/shared/types";
import type { ApiErrorBody, ApiErrorKind } from "@/shared/types/api-error";
import { defaultApiErrorKind } from "@/shared/types/api-error";
import { ApiClientError, malformedPayload } from "./error";

export { ApiClientError, isAbortError, malformedPayload } from "./error";
export type { ClientErrorKind } from "./error";

const CLIENT_FETCH_TIMEOUT_MS = 35_000;
const CONTRACT_VERSION_HEADER = "x-contract-version";
const NOT_MODIFIED = 304;
const MAX_RESPONSE_TEXT_SHOWN = 500;

const ETAG_STORE_MAX = 96;
const etagByUrl = new LruCache<string, string>(ETAG_STORE_MAX);

function rememberEtag(url: string, etag: string | null): void {
  if (etag === null) return;
  etagByUrl.set(url, etag);
}

interface QueryCtx {
  signal?: AbortSignal;
  client: QueryClient;
  queryKey: readonly unknown[];
}

export const contractSkew = ref(false);

function noteContractVersion(res: Response): void {
  const served = res.headers.get(CONTRACT_VERSION_HEADER);
  contractSkew.value = served !== null && served !== CONTRACT_VERSION;
}

function buildApiUrl(path: string): string {
  const [base, query] = path.split("?", 2);
  const params = new URLSearchParams(query);
  params.set(API_VERSION_PARAM, CACHE_VERSION);
  return `${base}?${params.toString()}`;
}

interface MergedSignal {
  signal: AbortSignal;
  dispose: () => void;
}

const NO_DISPOSE = (): void => {};

function withTimeout(signal: AbortSignal | undefined, ms: number): MergedSignal {
  const timeout = AbortSignal.timeout(ms);
  if (!signal) return { signal: timeout, dispose: NO_DISPOSE };
  if (signal.aborted) return { signal, dispose: NO_DISPOSE };
  if (timeout.aborted) return { signal: timeout, dispose: NO_DISPOSE };
  const ctrl = new AbortController();
  const onSignalAbort = (): void => {
    ctrl.abort(signal.reason);
  };
  const onTimeoutAbort = (): void => {
    ctrl.abort(timeout.reason);
  };
  signal.addEventListener("abort", onSignalAbort, { once: true });
  timeout.addEventListener("abort", onTimeoutAbort, { once: true });
  return {
    signal: ctrl.signal,
    dispose: () => {
      signal.removeEventListener("abort", onSignalAbort);
      timeout.removeEventListener("abort", onTimeoutAbort);
    },
  };
}

interface ParsedError {
  message: string;
  kind: ApiErrorKind;
  source?: ApiDomain;
  upstreamStatus?: number;
}

async function parseErrorResponse(res: Response): Promise<ParsedError> {
  const kind = defaultApiErrorKind(res.status);
  const ct = res.headers.get("content-type") ?? "";
  try {
    if (ct.includes("application/json")) {
      const body = (await res.json()) as ApiErrorBody | null;
      const error = body?.error;
      if (error !== undefined) {
        return {
          message: error.message,
          kind: error.kind ?? kind,
          source: error.source,
          upstreamStatus: error.upstreamStatus,
        };
      }
    } else {
      const text = await res.text();
      if (text) return { message: text.slice(0, MAX_RESPONSE_TEXT_SHOWN), kind };
    }
  } catch (e) {
    console.warn("[api] failed to parse error response:", e);
  }
  return { message: `HTTP ${res.status}: ${res.statusText}`, kind };
}

function retryAfterSeconds(header: string | null): number | undefined {
  const seconds = Number(header);
  return header !== null && Number.isFinite(seconds) && seconds > 0 ? seconds : undefined;
}

async function apiFetch<T>(
  path: string,
  signal: AbortSignal | undefined,
  previous: SourcePayload<T> | undefined,
): Promise<SourcePayload<T>> {
  const url = buildApiUrl(path);
  const etag = previous === undefined ? undefined : etagByUrl.get(url);
  const headers: Record<string, string> = { accept: "application/json" };
  if (etag !== undefined) headers["if-none-match"] = etag;
  const merged = withTimeout(signal, CLIENT_FETCH_TIMEOUT_MS);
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
