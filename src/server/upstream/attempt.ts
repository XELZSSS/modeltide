import { UpstreamError } from "@/server/api/errors";
import {
  abortFailure,
  classifyResponse,
  describeFetchError,
  isSubrequestLimit,
  type AttemptOutcome,
  type AttemptTiming,
} from "./failures";

interface FetchPolicy {
  timeoutMs: number;
  retries: number;
}

export type FetchOptions = Omit<RequestInit, "headers"> &
  FetchPolicy & {
    headers?: Record<string, string>;
  };

export type FetchOptionsInput = Omit<FetchOptions, keyof FetchPolicy> & Partial<FetchPolicy>;

export interface AttemptInput<T> {
  url: string;
  headers: Record<string, string>;
  read: (res: Response, signal: AbortSignal) => Promise<T>;
  signal: AbortSignal;
  deadline: AbortSignal;
  initSignal: AbortSignal | undefined;
  rest: Omit<FetchOptions, "timeoutMs" | "retries" | "headers" | "signal">;
}

export async function attemptFetch<T>(input: AttemptInput<T>, timing: AttemptTiming): Promise<AttemptOutcome<T>> {
  const { url, headers, read, signal, deadline, initSignal, rest } = input;
  const startedAt = Date.now();
  let res: Response | null = null;
  try {
    res = await fetch(url, { headers, signal, ...rest });
  } catch (err) {
    if (isSubrequestLimit(err)) {
      return { kind: "throw", error: new UpstreamError(`Subrequest limit hit for ${url}`, { retryable: false }) };
    }
    if (initSignal?.aborted) return { kind: "throw", error: abortFailure(url, initSignal) };
    const timedOut = deadline.aborted;
    return {
      kind: "fail",
      message: timedOut
        ? `Upstream timeout for ${url}: ${describeFetchError(err)}`
        : `Upstream network error for ${url}: ${describeFetchError(err)}`,
      cause: err,
      status: null,
      timedOut,
    };
  }
  timing.ttfbMs = Date.now() - startedAt;
  timing.status = res.status;
  const declared = Number(res.headers.get("content-length"));
  timing.bytes = Number.isFinite(declared) && declared > 0 ? declared : null;
  if (res.ok) {
    try {
      return { kind: "return", value: await read(res, signal) };
    } catch (err) {
      if (initSignal?.aborted) return { kind: "throw", error: abortFailure(url, initSignal) };
      if (err instanceof UpstreamError && err.causedByTimeout && deadline.aborted) {
        return { kind: "fail", message: err.message, cause: undefined, status: null, timedOut: true };
      }
      if (!(err instanceof UpstreamError) || !err.retryable || signal.aborted) {
        return { kind: "throw", error: err };
      }
      return { kind: "fail", message: err.message, cause: undefined, status: null, timedOut: false };
    }
  }
  return classifyResponse(res, url);
}
