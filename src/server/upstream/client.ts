import { MAX_HTML_BYTES, MAX_JSON_BYTES, MAX_RSC_BYTES } from "@/server/formats/limits";
import { UpstreamError } from "@/server/api/errors";
import { FEED_FETCH_OPTS, NETWORK_RETRY_BACKOFF_MS, UPSTREAM_FETCH_OPTS } from "./timeouts";
import { USER_AGENT, upstreamUrl } from "./config";
import type { Logger } from "@/server/api/logger";
import { acquireSlot, createSlotPool, releaseSlot, type SlotPool } from "./pools";
import { fetchBodyText, parseJsonBody } from "./body-readers";
import { computeBackoff, sleepAbortable } from "./retry";
import { abortFailure, finalError, type AttemptOutcome, type AttemptTiming } from "./failures";
import { attemptFetch, type AttemptInput, type FetchOptions, type FetchOptionsInput } from "./attempt";
import { logAttempt } from "./attempt-log";

function buildHeaders(userAgent: string, accept: string, extra?: Record<string, string>): Record<string, string> {
  return { "user-agent": userAgent, accept, ...extra };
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
      const input: AttemptInput<T> = { url, headers, read, signal, deadline, initSignal, rest };
      const outcome = await this.withSlot(
        signal,
        () => attemptFetch(input, timing),
        (): AttemptOutcome<T> =>
          initSignal?.aborted ? { kind: "throw", error: abortFailure(url, initSignal) } : { kind: "abort" },
      );
      logAttempt(this.log, url, { attempt, retries, startedAt, timing, outcome });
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
