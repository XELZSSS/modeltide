import { afterEach, describe, expect, it, vi } from "vitest";
import { HttpClient } from "./client";
import { USER_AGENT } from "./config";
import { acquireSlot, createSlotPool, releaseSlot, type SlotPool } from "./pools";
import { computeBackoff, parseRetryAfterMs } from "./retry";
import { BACKOFF_MAX_MS, RETRY_AFTER_MAX_MS, UPSTREAM_MAX_CONNECTIONS } from "./timeouts";

describe("client", () => {
  const OK_JSON = { ok: true };

  const fetchSpy = vi.spyOn(globalThis, "fetch");

  afterEach(() => {
    fetchSpy.mockReset();
  });

  function abortedSignal(name: string, message: string): AbortSignal {
    const controller = new AbortController();
    controller.abort(new DOMException(message, name));
    return controller.signal;
  }

  function okJson(body: unknown): Response {
    return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
  }

  function alwaysRespond(make: () => Response): void {
    fetchSpy.mockImplementation(async () => make());
  }

  function healthyJson(): void {
    alwaysRespond(() => okJson(OK_JSON));
  }

  function headersOfCall(index = 0): Record<string, string> {
    return fetchSpy.mock.calls[index]![1]!.headers as Record<string, string>;
  }

  describe("HttpClient abort classification", () => {
    it.each<[title: string, reason: string, message: string, expected: object]>([
      [
        "reports a caller hang-up as a 499 ClientAbortError",
        "AbortError",
        "gone",
        { name: "ClientAbortError", status: 499 },
      ],
      [
        "reports an expired execution budget as a 504 timeout instead of a hang-up",
        "TimeoutError",
        "Timed out",
        { name: "UpstreamError", status: 504, causedByTimeout: true },
      ],
    ])("%s", async (_title, reason, message, expected) => {
      healthyJson();
      const http = new HttpClient({ signal: abortedSignal(reason, message) });
      await expect(http.getFeed("https://example.test/feed", "application/rss+xml", 1024)).rejects.toMatchObject(
        expected,
      );
      expect(fetchSpy).not.toHaveBeenCalled();
    });
  });

  describe("HttpClient status handling", () => {
    it.each<[title: string, path: string, make: () => Response, expected: object]>([
      [
        "throws a non-retryable 429 immediately and surfaces Retry-After as milliseconds",
        "limited",
        () => new Response(null, { status: 429, headers: { "retry-after": "3" } }),
        { name: "UpstreamError", statusCode: 429, retryable: false, retryAfterMs: 3000 },
      ],
      [
        "throws on a 404 without retrying",
        "missing",
        () => new Response("missing", { status: 404 }),
        { name: "UpstreamError", statusCode: 404, retryable: false },
      ],
    ])("%s", async (_title, path, make, expected) => {
      alwaysRespond(make);
      await expect(new HttpClient().json(`https://example.test/${path}`)).rejects.toMatchObject(expected);
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });

    it("retries a 500 once and rethrows the last error once the retries are exhausted", async () => {
      fetchSpy
        .mockImplementationOnce(async () => new Response("boom", { status: 500 }))
        .mockImplementationOnce(async () => okJson(OK_JSON));
      await expect(new HttpClient().json("https://example.test/flaky")).resolves.toEqual({ ok: true });
      expect(fetchSpy).toHaveBeenCalledTimes(2);

      fetchSpy.mockReset();
      alwaysRespond(() => new Response("boom", { status: 500 }));
      await expect(new HttpClient().json("https://example.test/down")).rejects.toMatchObject({
        name: "UpstreamError",
        statusCode: 500,
        retryable: false,
      });
      expect(fetchSpy).toHaveBeenCalledTimes(2);
    });

    it("throws instead of buffering when the body exceeds maxBytes", async () => {
      alwaysRespond(() => new Response("x".repeat(64), { status: 200 }));
      await expect(new HttpClient().text("https://example.test/big", undefined, 16)).rejects.toMatchObject({
        name: "UpstreamError",
        message: expect.stringContaining("payload too large"),
      });
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe("HttpClient headers", () => {
    it.each<[title: string, call: (http: HttpClient) => Promise<unknown>, expected: Record<string, string>]>([
      [
        "sends the shared user-agent and the json accept header",
        (http) => http.json("https://example.test/headers"),
        { "user-agent": USER_AGENT, accept: "application/json" },
      ],
      [
        "uses the html accept header and the RSC marker for RSC reads",
        (http) => http.getRsc("https://example.test", "/page"),
        { "user-agent": USER_AGENT, accept: "text/html,application/xhtml+xml,*/*", RSC: "1" },
      ],
    ])("%s", async (_title, call, expected) => {
      healthyJson();
      await call(new HttpClient());
      expect(headersOfCall()).toEqual(expected);
    });
  });
});

describe("pools", () => {
  const live = (): AbortSignal => new AbortController().signal;

  const handedUp = (): DOMException => new DOMException("handed up", "AbortError");

  async function filledPool(): Promise<SlotPool> {
    const pool = createSlotPool();
    for (let i = 0; i < pool.max; i++) await acquireSlot(live(), pool);
    return pool;
  }

  describe("acquireSlot / releaseSlot", () => {
    it("queues an acquire past the cap until a slot is released", async () => {
      const pool = await filledPool();

      let settled = false;
      const pending = acquireSlot(live(), pool).then(() => {
        settled = true;
      });
      await Promise.resolve();
      expect(settled).toBe(false);
      expect(pool.waiters).toHaveLength(1);
      expect(pool.active).toBe(UPSTREAM_MAX_CONNECTIONS);

      releaseSlot(pool);
      await pending;
      expect(settled).toBe(true);
      expect(pool.waiters).toHaveLength(0);
      expect(pool.active).toBe(UPSTREAM_MAX_CONNECTIONS);
    });

    it("wakes queued waiters in FIFO order", async () => {
      const pool = await filledPool();

      const order: string[] = [];
      const a = acquireSlot(live(), pool).then(() => order.push("a"));
      const b = acquireSlot(live(), pool).then(() => order.push("b"));
      const c = acquireSlot(live(), pool).then(() => order.push("c"));
      await Promise.resolve();
      expect(pool.waiters).toHaveLength(3);

      releaseSlot(pool);
      await a;
      releaseSlot(pool);
      await b;
      releaseSlot(pool);
      await c;
      expect(order).toEqual(["a", "b", "c"]);
      expect(pool.active).toBe(UPSTREAM_MAX_CONNECTIONS);
    });

    it("rejects a queued waiter on abort and removes it from the queue", async () => {
      const pool = await filledPool();
      const controller = new AbortController();
      const reason = handedUp();
      const pending = acquireSlot(controller.signal, pool);
      await Promise.resolve();
      expect(pool.waiters).toHaveLength(1);

      controller.abort(reason);
      await expect(pending).rejects.toBe(reason);
      expect(pool.waiters).toHaveLength(0);

      releaseSlot(pool);
      expect(pool.active).toBe(UPSTREAM_MAX_CONNECTIONS - 1);
    });
  });
});

describe("retry", () => {
  const BACKOFF_BASE_MS = 500;
  const BACKOFF_JITTER_MS = 250;

  function retryAfterResponse(value?: string): Response {
    return new Response(null, { status: 429, headers: value == null ? {} : { "retry-after": value } });
  }

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("computeBackoff", () => {
    it.each([
      [0, BACKOFF_BASE_MS],
      [1, 2 * BACKOFF_BASE_MS],
      [6, BACKOFF_MAX_MS],
    ])("doubles from the base for attempt %i", (attempt, expected) => {
      vi.spyOn(Math, "random").mockReturnValue(0);
      expect(computeBackoff(attempt)).toBe(expected);
    });

    it("adds at most BACKOFF_JITTER_MS of jitter on top of the base delay", () => {
      vi.spyOn(Math, "random").mockReturnValue(0.999_999);
      expect(computeBackoff(0)).toBeGreaterThanOrEqual(BACKOFF_BASE_MS);
      expect(computeBackoff(0)).toBeLessThan(BACKOFF_BASE_MS + BACKOFF_JITTER_MS);
      expect(computeBackoff(2)).toBe(BACKOFF_MAX_MS);
    });
  });

  const RETRY_AFTER_CASES: ReadonlyArray<[title: string, header: string | undefined, expected: number | null]> = [
    ["reads delta-seconds as milliseconds", "3", 3000],
    ["returns null for a zero delta", "0", null],
    ["clamps a huge delta-seconds value to RETRY_AFTER_MAX_MS", "3600", RETRY_AFTER_MAX_MS],
  ];

  describe("parseRetryAfterMs", () => {
    it.each(RETRY_AFTER_CASES)("%s", (_title, header, expected) => {
      expect(parseRetryAfterMs(retryAfterResponse(header))).toBe(expected);
    });

    it("reads an HTTP-date as the remaining delay and returns null once that moment has passed", () => {
      const delay = parseRetryAfterMs(retryAfterResponse(new Date(Date.now() + 10_000).toUTCString()));
      expect(delay).toBeGreaterThan(8_000);
      expect(delay).toBeLessThanOrEqual(10_000);
      expect(parseRetryAfterMs(retryAfterResponse(new Date(Date.now() - 60_000).toUTCString()))).toBeNull();
    });
  });
});
