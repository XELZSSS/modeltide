import { ApiError, ClientAbortError, UpstreamError, isTimeoutLike } from "./errors";
import { logger } from "./logger";
import { BROWSER_NO_STORE_HEADER, CDN_NO_STORE_HEADER, applyApiHeaders } from "./headers";
import { errMsg } from "@/shared/utils";
import type { ApiDomain } from "@/shared/contract";
import { defaultApiErrorKind, type ApiErrorBody, type ApiErrorKind } from "@/shared/types/api-error";

interface ErrorDetail {
  source?: ApiDomain;
  upstreamStatus?: number;
}

function errorHeaders(): Headers {
  const headers = new Headers({
    "content-type": "application/json",
    "Cache-Control": BROWSER_NO_STORE_HEADER,
    "CDN-Cache-Control": CDN_NO_STORE_HEADER,
  });
  applyApiHeaders(headers);
  return headers;
}

function errorJson(status: number, kind: ApiErrorKind, message: string, detail?: ErrorDetail): Response {
  const body: ApiErrorBody = { error: { code: status, kind, message, ...detail } };
  return Response.json(body, { status, headers: errorHeaders() });
}

const RATE_LIMIT_FALLBACK_S = 60;

function rateLimitedResponse(retryAfterMs: number | undefined, source: ApiDomain): Response {
  const seconds = retryAfterMs == null ? RATE_LIMIT_FALLBACK_S : Math.max(1, Math.ceil(retryAfterMs / 1000));
  const res = errorJson(503, "rate-limited", "Upstream rate limited, retry shortly", { source, upstreamStatus: 429 });
  res.headers.set("Retry-After", String(seconds));
  return res;
}

export function methodNotAllowedResponse(): Response {
  const res = errorJson(405, "method-not-allowed", "Method not allowed");
  res.headers.set("Allow", "GET, HEAD");
  return res;
}

export function notFoundResponse(): Response {
  return errorJson(404, "not-found", "Not found");
}

export function stripBodyForHead(res: Response): Response {
  const headers = new Headers(res.headers);
  headers.delete("content-length");
  headers.delete("content-encoding");
  return new Response(null, { status: res.status, headers });
}

function upstreamDetail(err: unknown, source: ApiDomain): ErrorDetail {
  return err instanceof UpstreamError && err.statusCode != null
    ? { source, upstreamStatus: err.statusCode }
    : { source };
}

export function mapApiError(
  err: unknown,
  method: string,
  path: string,
  clientAborted: boolean,
  source: ApiDomain,
): Response {
  if (clientAborted || err instanceof ClientAbortError) {
    return errorJson(499, "client-abort", "Client closed request", { source });
  }
  if (isTimeoutLike(err)) {
    logger("warn", `[upstream-timeout] ${method} ${path} ${errMsg(err)}`);
    return errorJson(504, "timeout", "Upstream request timed out", upstreamDetail(err, source));
  }
  if (err instanceof UpstreamError && err.statusCode === 429) {
    logger("warn", `[upstream-rate-limit] ${method} ${path} retryAfterMs=${err.retryAfterMs ?? "none"}`);
    return rateLimitedResponse(err.retryAfterMs, source);
  }
  if (err instanceof ApiError) {
    if (err.status === 502) {
      const detail = upstreamDetail(err, source);
      const origin = detail.upstreamStatus === undefined ? "" : ` (upstream ${detail.upstreamStatus})`;
      logger("warn", `[upstream] ${method} ${path} ${err.message}${origin}`);
      return errorJson(502, "upstream-unavailable", "Upstream data source temporarily unavailable", detail);
    }
    return errorJson(err.status, defaultApiErrorKind(err.status), err.message, { source });
  }
  logger("error", `[unhandled] ${method} ${path} ${errMsg(err)}`);
  return errorJson(500, "internal", "Internal server error", { source });
}
