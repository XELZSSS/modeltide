import { MAX_HTML_BYTES, MAX_JSON_BYTES, MAX_RSC_BYTES, USER_AGENT, upstreamUrl } from "./upstream";
import { FEED_FETCH_OPTS, NETWORK_RETRY_BACKOFF_MS, UPSTREAM_FETCH_OPTS } from "./timeouts";
import { ClientAbortError, UpstreamError, errMsg } from "@/server/api/errors";
import type { Logger } from "@/server/api/logger";
import { acquireSlot, createSlotPool, releaseSlot, type SlotPool } from "./pools";
import { fetchBodyText, parseJsonBody } from "./body-readers";
import { parseRetryAfterMs, computeBackoff, sleepAbortable } from "./retry";

interface FetchPolicy {
  timeoutMs: number;
  retries: number;
}

type FetchOptions = Omit<RequestInit, "headers"> &
  FetchPolicy & {
    headers?: Record<string, string>;
  };

type FetchOptionsInput = Omit<FetchOptions, keyof FetchPolicy> & Partial<FetchPolicy>;

function buildHeaders(userAgent: string, accept: string, extra?: Record<string, string>): Record<string, string> {
  return { "user-agent": userAgent, accept, ...extra };
}

function isSubrequestLimit(err: unknown): boolean {
  const msg = errMsg(err);
  return msg.includes("Too many subrequests");
}

const FETCH_ERROR_DETAIL_MAX = 160;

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

function failureCode(cause: unknown): string {
  const code = (cause as { code?: unknown } | null | undefined)?.code;
  if (typeof code === "string" && code !== "") return code;
  return errMsg(cause ?? "unknown").slice(0, 80);
}

function shortTarget(url: string): string {
  const parsed = new URL(url);
  const target = `${parsed.host}${parsed.pathname}`;
  return target.length > 64 ? `${target.slice(0, 61)}...` : target;
}

function abortedByDeadline(signal: AbortSignal): boolean {
  const reason = signal.reason as { name?: unknown } | undefined;
  return reason?.name === "TimeoutError";
}

function abortFailure(url: string, signal: AbortSignal): Error {
  return abortedByDeadline(signal)
    ? new UpstreamError(`Upstream deadline exceeded for ${url}`, { timeout: true })
    : new ClientAbortError(`Client aborted fetch for ${url}`);
}

type AttemptOutcome<T> =
  | { kind: "return"; value: T }
  | { kind: "throw"; error: unknown }
  | { kind: "abort" }
  | { kind: "fail"; message: string | null; cause: unknown; status: number | null; timedOut: boolean };

type FailOutcome = Extract<AttemptOutcome<unknown>, { kind: "fail" }>;

interface AttemptTiming {
  ttfbMs: number | null;
  bytes: number | null;
  status: number | null;
}

interface AttemptInput<T> {
  url: string;
  headers: Record<string, string>;
  read: (res: Response, signal: AbortSignal) => Promise<T>;
  signal: AbortSignal;
  deadline: AbortSignal;
  initSignal: AbortSignal | undefined;
  rest: Omit<FetchOptions, "timeoutMs" | "retries" | "headers" | "signal">;
}

function failureOptions(fail: FailOutcome): { timeout: true } | { status: number } | { retryable: true } {
  if (fail.timedOut) return { timeout: true };
  if (fail.status != null) return { status: fail.status };
  return { retryable: true };
}

function finalError(url: string, fail: FailOutcome): UpstreamError {
  const err = new UpstreamError(fail.message ?? `HTTP failed for ${url}`, failureOptions(fail));
  if (fail.cause !== undefined) err.cause = fail.cause;
  return err;
}

function classifyResponse(res: Response, url: string): AttemptOutcome<never> {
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

export class HttpClient {
  private defaultSignal?: AbortSignal;
  readonly pools: SlotPool;
  private log?: Logger;
  constructor(opts?: { signal?: AbortSignal; pools?: SlotPool; log?: Logger }) {
    this.defaultSignal = opts?.signal;
    this.pools = opts?.pools ?? createSlotPool();
    this.log = opts?.log;
  }

  private async withSlot<T>(signal: AbortSignal, run: () => Promise<T>, onAbort: () => T): Promise<T> {
    try {
      await acquireSlot(signal, this.pools);
    } catch {
      return onAbort();
    }
    try {
      return await run();
    } finally {
      releaseSlot(this.pools);
    }
  }

  private async attemptFetch<T>(input: AttemptInput<T>, timing: AttemptTiming): Promise<AttemptOutcome<T>> {
    const { url, headers, read, signal, deadline, initSignal, rest } = input;
    const startedAt = Date.now();
    let res: Response | null = null;
    try {
      res = await fetch(url, { headers, signal, ...rest });
    } catch (err) {
      if (isSubrequestLimit(err)) {
        return {
          kind: "throw",
          error: new UpstreamError(`Subrequest limit hit for ${url}`, { retryable: false }),
        };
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
        if (initSignal?.aborted) {
          return { kind: "throw", error: abortFailure(url, initSignal) };
        }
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

  private async doFetch<T>(
    url: string,
    init: FetchOptions,
    accept: string,
    read: (res: Response, signal: AbortSignal) => Promise<T>,
  ): Promise<T> {
    const { timeoutMs, retries, headers: initHeaders, signal: initSignalOpt, ...rest } = init;
    const initSignal = initSignalOpt ?? this.defaultSignal;
    const headers = buildHeaders(USER_AGENT, accept, initHeaders);
    for (let attempt = 0; attempt <= retries; attempt++) {
      const deadline = AbortSignal.timeout(timeoutMs);
      const signal = initSignal ? AbortSignal.any([initSignal, deadline]) : deadline;
      const timing: AttemptTiming = { ttfbMs: null, bytes: null, status: null };
      const startedAt = Date.now();
      const outcome = await this.withSlot(
        signal,
        () => this.attemptFetch({ url, headers, read, signal, deadline, initSignal, rest }, timing),
        (): AttemptOutcome<T> =>
          initSignal?.aborted ? { kind: "throw", error: abortFailure(url, initSignal) } : { kind: "abort" },
      );
      this.logAttempt(url, { attempt, retries, startedAt, timing, outcome });
      if (outcome.kind === "return") return outcome.value;
      if (outcome.kind === "throw") throw outcome.error;
      if (outcome.kind === "abort") {
        throw new UpstreamError(`Upstream deadline exceeded for ${url}`, { timeout: true });
      }
      if (attempt === retries) throw finalError(url, outcome);
      const networkFailure = outcome.status === null && !outcome.timedOut;
      await sleepAbortable(networkFailure ? NETWORK_RETRY_BACKOFF_MS : computeBackoff(attempt), initSignal);
      if (initSignal?.aborted) throw abortFailure(url, initSignal);
    }
    throw new UpstreamError(`HTTP failed for ${url}`);
  }

  private logAttempt<T>(
    url: string,
    attempt: {
      attempt: number;
      retries: number;
      startedAt: number;
      timing: AttemptTiming;
      outcome: AttemptOutcome<T>;
    },
  ): void {
    if (!this.log) return;
    const { timing, outcome } = attempt;
    const parts = [
      `status=${timing.status ?? "-"}`,
      `ttfb=${timing.ttfbMs == null ? "-" : `${timing.ttfbMs}ms`}`,
      `total=${Date.now() - attempt.startedAt}ms`,
      `attempt=${attempt.attempt + 1}/${attempt.retries + 1}`,
    ];
    if (timing.bytes != null) parts.push(`bytes=${timing.bytes}`);
    if (outcome.kind === "fail") parts.push(`cause=${outcome.timedOut ? "timeout" : failureCode(outcome.cause)}`);
    if (outcome.kind === "throw") parts.push(`cause=${failureCode(outcome.error)}`);
    if (outcome.kind === "abort") parts.push("cause=aborted");
    this.log("info", `[upstream] ${shortTarget(url)} ${parts.join(" ")}`);
  }

  async json<T>(url: string, init?: FetchOptionsInput, maxBytes: number = MAX_JSON_BYTES): Promise<T> {
    return this.doFetch(url, { ...UPSTREAM_FETCH_OPTS, ...init }, "application/json", (res, signal) =>
      parseJsonBody<T>(url, res, maxBytes, signal),
    );
  }

  async text(url: string, init?: FetchOptionsInput, maxBytes: number = MAX_HTML_BYTES): Promise<string> {
    return this.doFetch(
      url,
      { ...UPSTREAM_FETCH_OPTS, ...init },
      "text/html,application/xhtml+xml,*/*",
      (res, signal) => fetchBodyText(url, res, maxBytes, signal),
    );
  }
  async getRsc(base: string, path: string): Promise<string> {
    return this.text(upstreamUrl(base, path), { headers: { RSC: "1" } }, MAX_RSC_BYTES);
  }

  async getFeed(url: string, accept: string, maxBytes: number): Promise<string> {
    return this.text(url, { headers: { accept }, ...FEED_FETCH_OPTS }, maxBytes);
  }
}
