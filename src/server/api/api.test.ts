import { describe, expect, it } from "vitest";
import { API_VERSION_PARAM } from "@/shared/config/api";
import { CACHE_VERSION, CONTRACT_VERSION } from "@/shared/config/cache-version.gen.ts";
import type { ApiErrorBody } from "@/shared/types/api-error";
import { served } from "@/server/core/served-payload";
import { ClientAbortError, UpstreamError, ValidationError, isTimeoutLike, rethrowIfAllAborted } from "./errors";
import { handleApiRoute, type ApiRouteDef } from "./router";
import {
  applyApiHeaders,
  cacheDurationsForTtl,
  ifNoneMatchSatisfied,
  payloadEtag,
  renderCacheSpec,
  renderPartialCacheSpec,
  type CacheSpec,
} from "./headers";
import { qEnum, qStr, validateQuery, type QuerySchema } from "./validation";

describe("router", () => {
  const STAMPED_AT = Date.parse("2026-01-01T00:00:00.000Z");
  const payloadOf = (partial: boolean) => served({ data: [], partial }, { producedAt: STAMPED_AT });

  const API_TEST_URL = "http://localhost/api/test";
  const VERSIONED_SORT_QUERY = `?sort=trendingScore&${API_VERSION_PARAM}=sha-abc`;
  const UNKNOWN_ALONGSIDE_VALID_QUERY = `?sort=trendingScore&direction=-1&${API_VERSION_PARAM}=sha-abc`;

  function route(overrides: Partial<ApiRouteDef> = {}): ApiRouteDef {
    return {
      domain: "artificialIndex",
      cache: cacheDurationsForTtl(30 * 60_000),
      handler: async () => payloadOf(false),
      ...overrides,
    };
  }

  const SORT_ROUTE = route({
    query: { sort: { type: "enum", values: ["trendingScore"], default: "trendingScore" } },
  });

  async function call(query: string, def: ApiRouteDef = route()): Promise<Response> {
    const url = new URL(`${API_TEST_URL}${query}`);
    return handleApiRoute(new Request(url), {}, url, def);
  }

  describe("handleApiRoute query validation", () => {
    it.each([
      ["accepts a declared param and the contract version param", VERSIONED_SORT_QUERY, SORT_ROUTE, 200],
      ["rejects unknown params even when a valid one is present", UNKNOWN_ALONGSIDE_VALID_QUERY, route(), 400],
    ] as const)("%s", async (_name, query, def, expectedStatus) => {
      const res = await call(query, def);
      expect(res.status).toBe(expectedStatus);
      if (expectedStatus === 400) {
        const body = (await res.json()) as ApiErrorBody;
        expect(body.error.message).toContain("direction");
        expect(body.error).toMatchObject({ kind: "validation", source: "artificialIndex" });
      }
    });
  });

  describe("handleApiRoute error mapping", () => {
    function failing(err: unknown): ApiRouteDef {
      return route({
        handler: () => Promise.reject(err),
      });
    }

    it.each<
      [
        title: string,
        err: unknown,
        expectedStatus: number,
        expectedRetryAfter: string | null,
        expected: Partial<ApiErrorBody["error"]>,
      ]
    >([
      [
        "answers a rate-limited upstream with 503 + Retry-After instead of a generic 502",
        new UpstreamError("HTTP 429", { status: 429, retryAfterMs: 3_000 }),
        503,
        "3",
        { kind: "rate-limited" },
      ],
      [
        "falls back to a sane Retry-After when the upstream sends none",
        new UpstreamError("HTTP 429", { status: 429 }),
        503,
        "60",
        { kind: "rate-limited" },
      ],
      [
        "keeps a non-429 upstream failure on the 502 path, naming the status the upstream answered with",
        new UpstreamError("HTTP 500", { status: 500 }),
        502,
        null,
        { kind: "upstream-unavailable", upstreamStatus: 500 },
      ],
    ])("%s", async (_title, err, expectedStatus, expectedRetryAfter, expected) => {
      const res = await call("", failing(err));
      expect(res.status).toBe(expectedStatus);
      expect(res.headers.get("Retry-After")).toBe(expectedRetryAfter);
      expect(res.headers.get("Cache-Control")).toContain("no-store");
      expect(((await res.json()) as ApiErrorBody).error).toMatchObject({ ...expected, source: "artificialIndex" });
    });

    it.each([
      ["a timeout as 504", 504, "timeout", new UpstreamError("slow", { timeout: true })],
      ["a hung-up caller as 499", 499, "client-abort", new ClientAbortError("gone")],
    ] as const)("%s", async (_case, expectedStatus, expectedKind, err) => {
      const res = await call("", failing(err));
      expect(res.status).toBe(expectedStatus);
      expect(((await res.json()) as ApiErrorBody).error.kind).toBe(expectedKind);
    });
  });

  describe("handleApiRoute validators", () => {
    it.each([
      ["revalidates when a payload degrades, so a 304 cannot hide the stale fallback", true, 200],
      ["answers 304 for an unchanged payload", false, 304],
    ] as const)("%s", async (_title, degraded, expectedStatus) => {
      const fresh = route();
      const etag = (await call("", fresh)).headers.get("ETag");
      expect(etag).not.toBeNull();

      const def = degraded ? route({ handler: async () => payloadOf(true) }) : fresh;
      const url = new URL(API_TEST_URL);
      const res = await handleApiRoute(
        new Request(url, { headers: { "if-none-match": etag as string } }),
        {},
        url,
        def,
      );
      expect(res.status).toBe(expectedStatus);
    });
  });
});

describe("headers", () => {
  const FETCHED_AT = "2026-01-01T00:00:00.000Z";
  const ONE_HOUR_MS = 60 * 60_000;
  const CONTRACT_VERSION_HEADER = "X-Contract-Version";
  const WITHHOLDING_DURATIONS = { browserMaxAgeS: 30, cdnMaxAgeS: 60, swrCapS: 60 };

  const ETAG_CASES: ReadonlyArray<[title: string, variant: Parameters<typeof payloadEtag>[1], expected: string]> = [
    ["identifies a payload by fetch time and row count", { rows: 194 }, `W/"${FETCHED_AT}-194"`],
    ["omits the row-count suffix for a non-list payload", {}, `W/"${FETCHED_AT}"`],
  ];

  const TTL_CASES: ReadonlyArray<[title: string, ttlMs: number, expected: CacheSpec]> = [
    [
      "gives the browser half of the server TTL and the CDN the full window",
      10 * 60_000,
      { browser: "public, max-age=300", cdn: "public, max-age=600, stale-while-revalidate=300, stale-if-error=86400" },
    ],
    [
      "keeps the browser window at least 30s for a short TTL and caps both at 30 minutes",
      30_000,
      { browser: "public, max-age=30", cdn: "public, max-age=30, stale-while-revalidate=30, stale-if-error=86400" },
    ],
  ];

  function appliedHeaders(): Headers {
    const headers = new Headers();
    applyApiHeaders(headers);
    return headers;
  }

  describe("cacheDurationsForTtl", () => {
    it.each(TTL_CASES)("%s", (_title, ttlMs, expected) => {
      expect(renderCacheSpec(cacheDurationsForTtl(ttlMs))).toEqual(expected);
    });

    it("caps both windows at 30 minutes", () => {
      expect(renderCacheSpec(cacheDurationsForTtl(ONE_HOUR_MS))).toEqual({
        browser: "public, max-age=900",
        cdn: "public, max-age=1800, stale-while-revalidate=300, stale-if-error=86400",
      });
    });
  });

  describe("renderPartialCacheSpec", () => {
    it("tightens both freshness windows, keeps the stale-if-error window and never grants one that was withheld", () => {
      expect(renderPartialCacheSpec(cacheDurationsForTtl(ONE_HOUR_MS))).toEqual({
        browser: "public, max-age=30",
        cdn: "public, max-age=60, stale-while-revalidate=60, stale-if-error=86400",
      });
      expect(renderCacheSpec(WITHHOLDING_DURATIONS).cdn).not.toContain("stale-if-error");
      expect(renderPartialCacheSpec(WITHHOLDING_DURATIONS).cdn).not.toContain("stale-if-error");
    });
  });

  describe("payloadEtag", () => {
    it.each(ETAG_CASES)("%s", (_title, variant, expected) => {
      expect(payloadEtag(FETCHED_AT, variant)).toBe(expected);
    });

    it("changes when the payload degrades, so a 304 never hides the stale fallback", () => {
      const fresh = payloadEtag(FETCHED_AT, { rows: 7 });
      const degraded = payloadEtag(FETCHED_AT, { rows: 7, partial: true });
      expect(degraded).not.toBe(fresh);
      expect(ifNoneMatchSatisfied(`"${fresh.replace(/^W\//, "")}"`, degraded)).toBe(false);
    });
  });

  describe("ifNoneMatchSatisfied", () => {
    const etag = 'W/"abc-1"';

    it.each<[title: string, ifNoneMatch: string | null, expected: boolean]>([
      ["matches the same validator in weak or strong form", 'W/"abc-1"', true],
      ["matches any entry of a comma-separated list or the wildcard", 'W/"other", "abc-1"', true],
      ["rejects a different validator or a missing header", 'W/"abc-2"', false],
    ])("%s", (_title, ifNoneMatch, expected) => {
      expect(ifNoneMatchSatisfied(ifNoneMatch, etag)).toBe(expected);
    });
  });

  describe("applyApiHeaders", () => {
    it("advertises only the payload contract version", () => {
      const headers = appliedHeaders();
      expect(headers.get(CONTRACT_VERSION_HEADER)).toBe(CONTRACT_VERSION);
      expect([...headers.keys()]).toEqual(["x-contract-version"]);
      expect(headers.get(CONTRACT_VERSION_HEADER)).not.toBe(CACHE_VERSION);
    });
  });
});

describe("validation", () => {
  const SORTS = ["trendingScore", "downloads"] as const;
  const ID_SCHEMA: QuerySchema = { id: qStr() };
  const SORT_SCHEMA: QuerySchema = { sort: qEnum(SORTS, "trendingScore") };

  type RawQuery = Record<string, string | string[]>;
  type AcceptedCase = [name: string, raw: RawQuery, schema: QuerySchema, answer: unknown];
  type RejectedCase = [name: string, raw: RawQuery, schema: QuerySchema, message: RegExp];

  const ACCEPTED_CASES: ReadonlyArray<AcceptedCase> = [
    ["absent enum param, defaulted", {}, SORT_SCHEMA, { sort: "trendingScore" }],
    ["undeclared params, dropped", { sort: "downloads", id: "org/model" }, SORT_SCHEMA, { sort: "downloads" }],
  ];

  const REJECTED_CASES: ReadonlyArray<RejectedCase> = [
    ["required string, missing", {}, ID_SCHEMA, /"id" is required/],
    ["unknown enum value", { sort: "nope" }, SORT_SCHEMA, /must be one of: trendingScore, downloads/],
    ["value over the per-param length cap", { id: "abcdef" }, { id: qStr({ maxLength: 5 }) }, /must be <= 5 chars/],
  ];

  describe("validateQuery", () => {
    it.each(ACCEPTED_CASES)("accepts %s", (_name, raw, schema, answer) => {
      expect(validateQuery(raw, schema)).toEqual(answer);
    });

    it.each(REJECTED_CASES)("rejects %s", (_name, raw, schema, message) => {
      expect(() => validateQuery(raw, schema)).toThrow(message);
    });

    it("rejects with a ValidationError", () => {
      expect(() => validateQuery({}, ID_SCHEMA)).toThrow(ValidationError);
    });
  });
});

describe("errors", () => {
  const ABORT_MESSAGE = "gone";

  describe("isTimeoutLike", () => {
    it("flags timeouts, including timeout-shaped DOMExceptions, but not plain failures or aborts", () => {
      expect(isTimeoutLike(new UpstreamError("boom", { timeout: true }))).toBe(true);
      expect(isTimeoutLike(new DOMException("t", "TimeoutError"))).toBe(true);
      expect(isTimeoutLike(new UpstreamError("boom"))).toBe(false);
      expect(isTimeoutLike(new ClientAbortError(ABORT_MESSAGE))).toBe(false);
    });
  });

  describe("rethrowIfAllAborted", () => {
    const abortedLeg = { status: "rejected", reason: new ClientAbortError(ABORT_MESSAGE) } as const;

    it("rethrows only when every leg was aborted by the caller", () => {
      expect(() => rethrowIfAllAborted([abortedLeg])).toThrow(ClientAbortError);
      expect(() => rethrowIfAllAborted([abortedLeg, { status: "fulfilled", value: 1 }])).not.toThrow();
    });
  });
});
