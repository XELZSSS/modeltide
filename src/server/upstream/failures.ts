import { ClientAbortError, UpstreamError } from "@/server/api/errors";
import { errMsg } from "@/shared/utils";
import { parseRetryAfterMs } from "./retry";

const FETCH_ERROR_DETAIL_MAX = 160;

export function isSubrequestLimit(err: unknown): boolean {
  return errMsg(err).includes("Too many subrequests");
}

function describeFetchError(err: unknown): string {
  const parts: string[] = [];
  const msg = errMsg(err);
  if (msg) parts.push(msg);
  if (err instanceof Error && err.cause != null) {
    const causeMsg = errMsg(err.cause);
    if (causeMsg && causeMsg !== msg) parts.push(`cause: ${causeMsg}`);
  }
  const joined = parts.join(" | ").slice(0, FETCH_ERROR_DETAIL_MAX);
  return joined || "unknown fetch failure";
}

export function failureCode(cause: unknown): string {
  const code = (cause as { code?: unknown } | null | undefined)?.code;
  if (typeof code === "string" && code !== "") return code;
  return errMsg(cause ?? "unknown").slice(0, 80);
}

export function shortTarget(url: string): string {
  const parsed = new URL(url);
  const target = `${parsed.host}${parsed.pathname}`;
  return target.length > 64 ? `${target.slice(0, 61)}...` : target;
}

function abortedByDeadline(signal: AbortSignal): boolean {
  const reason = signal.reason as { name?: unknown } | undefined;
  return reason?.name === "TimeoutError";
}

export function abortFailure(url: string, signal: AbortSignal): Error {
  return abortedByDeadline(signal)
    ? new UpstreamError(`Upstream deadline exceeded for ${url}`, { timeout: true })
    : new ClientAbortError(`Client aborted fetch for ${url}`);
}

export type AttemptOutcome<T> =
  | { kind: "return"; value: T }
  | { kind: "throw"; error: unknown }
  | { kind: "abort" }
  | { kind: "fail"; message: string | null; cause: unknown; status: number | null; timedOut: boolean };

type FailOutcome = Extract<AttemptOutcome<unknown>, { kind: "fail" }>;

export interface AttemptTiming {
  ttfbMs: number | null;
  bytes: number | null;
  status: number | null;
}

function failureOptions(fail: FailOutcome): { timeout: true } | { status: number } | { retryable: true } {
  if (fail.timedOut) return { timeout: true };
  if (fail.status != null) return { status: fail.status };
  return { retryable: true };
}

export function finalError(url: string, fail: FailOutcome): UpstreamError {
  const err = new UpstreamError(fail.message ?? `HTTP failed for ${url}`, failureOptions(fail));
  if (fail.cause !== undefined) err.cause = fail.cause;
  return err;
}

export function classifyResponse(res: Response, url: string): AttemptOutcome<never> {
  void res.body?.cancel()?.catch(() => {});
  if (res.status === 429) {
    const retryAfterMs = parseRetryAfterMs(res);
    return {
      kind: "throw",
      error: new UpstreamError(`HTTP ${res.status} for ${url}`, {
        status: res.status,
        retryable: false,
        ...(retryAfterMs != null ? { retryAfterMs } : {}),
      }),
    };
  }
  if (res.status >= 400 && res.status < 500 && res.status !== 408) {
    return { kind: "throw", error: new UpstreamError(`HTTP ${res.status} for ${url}`, { status: res.status }) };
  }
  return {
    kind: "fail",
    message: `HTTP ${res.status} for ${url}`,
    cause: undefined,
    status: res.status,
    timedOut: false,
  };
}

export { describeFetchError };
