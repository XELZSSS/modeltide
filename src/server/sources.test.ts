// Source-layer wiring tests: each domain handler is driven by a fake ctx whose
// http stub serves fixture payloads, so fetch/parse/partial behaviour is covered
// without touching the network. The parse layer itself lives in the per-domain
// suites (per-domain parse suites, assemble.test.ts, cache.test.ts).
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AppContext } from "./api/context";
import type { Logger } from "./api/logger";
import { CacheService, resetModuleCachesForTests } from "./cache/service";
import { normalizeNewsLink, sourceNameFromUrl } from "./formats/url";
import { getOpenSourceModels } from "./huggingface/source";
import { getNews } from "./news/source";
import { rssFeeds } from "./news/feeds";
import { getModelDirectory } from "./openrouter/directory";
import { getOpenRouterRankings } from "./openrouter/rankings";
import { getClosedReleases } from "./releases/source";
import { aaLeaderboardRow } from "@/test/fixtures";

const silentLog: Logger = () => {};

function fakeCtx(http: unknown): AppContext {
  const log = vi.fn<Logger>();
  const ctx = {
    cache: new CacheService(undefined, "v-test-sources", { log: silentLog }),
    http,
    kv: undefined,
    log,
  };
  return ctx as unknown as AppContext;
}

function hfRow(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    _id: "68a1b2c3d4e5f6a7b8c9d0e1",
    id: "acme/model-7b",
    author: "acme",
    downloads: 100,
    likes: 10,
    tags: ["license:apache-2.0", "text-generation"],
    pipeline_tag: "text-generation",
    createdAt: "2025-06-01T00:00:00.000Z",
    lastModified: "2026-04-19T08:00:00.000Z",
    ...overrides,
  };
}

const rssItem = (title: string, link: string, pubDate: string): string =>
  "<item><title>" + title + "</title><link>" + link + "</link><pubDate>" + pubDate + "</pubDate></item>";
const rssDoc = (items: string): string =>
  '<?xml version="1.0"?><rss version="2.0"><channel><title>T</title>' + items + "</channel></rss>";

function pricedRow(id: string): Record<string, unknown> {
  return {
    id,
    pricing: { prompt: "0.000001", completion: "0.000002", input_cache_read: "-1", input_cache_write: "-1" },
  };
}

function rankRow(slug: string, promptTokens: number, completionTokens: number): Record<string, unknown> {
  return {
    date: "2026-08-01",
    model_permaslug: slug,
    variant: "std",
    variant_permaslug: slug,
    total_completion_tokens: completionTokens,
    total_prompt_tokens: promptTokens,
    count: 2,
    change: 1,
  };
}

beforeEach(() => resetModuleCachesForTests());

describe("normalizeNewsLink / sourceNameFromUrl", () => {
  it("lowercases the host, strips trailing slashes and keeps port and query", () => {
    expect(normalizeNewsLink("HTTPS://Example.COM/Path/")).toBe("https://example.com/Path");
    expect(normalizeNewsLink("https://x.example:8443/a/?b=1")).toBe("https://x.example:8443/a?b=1");
    expect(normalizeNewsLink("https://x.example")).toBe("https://x.example/");
  });

  it("returns null for unparseable links", () => {
    expect(normalizeNewsLink("not a url")).toBeNull();
    expect(normalizeNewsLink("   ")).toBeNull();
    expect(normalizeNewsLink("")).toBeNull();
  });

  it("extracts the hostname or null", () => {
    expect(sourceNameFromUrl("https://sub.example.com/feed")).toBe("sub.example.com");
    expect(sourceNameFromUrl("::bad")).toBeNull();
  });
});

describe("huggingface source", () => {
  const rows = [
    hfRow(),
    hfRow({ id: "acme/zero-model", downloads: 0, tags: ["license:mit", "text-generation"] }),
    hfRow({ id: "acme/unlicensed", downloads: 9999, tags: ["text-generation"] }),
  ];

  it("keeps only licensed rows with downloads on a usage-ranked sort", async () => {
    const ctx = fakeCtx({ json: () => Promise.resolve(rows) });
    const res = await getOpenSourceModels(ctx, { sort: "downloads" });
    expect(res.payload.data.map((m) => m.id)).toEqual(["acme/model-7b"]);
    expect(res.payload.data[0]).toMatchObject({ license: "apache-2.0", downloads: 100, task: "text-generation" });
  });

  it("keeps licensed zero-download rows on a recency sort", async () => {
    const ctx = fakeCtx({ json: () => Promise.resolve(rows) });
    const res = await getOpenSourceModels(ctx, { sort: "createdAt" });
    expect(res.payload.data.map((m) => m.id)).toEqual(["acme/model-7b", "acme/zero-model"]);
  });

  it("serves a single model by id with tags intact", async () => {
    const ctx = fakeCtx({ json: () => Promise.resolve(hfRow()) });
    const res = await getOpenSourceModels(ctx, { sort: "downloads", id: "acme/model-7b" });
    expect(res.payload.data).toHaveLength(1);
    expect(res.payload.data[0]?.license).toBe("apache-2.0");
    expect(res.payload.data[0]?.tags).toEqual(["license:apache-2.0", "text-generation"]);
  });

  it("returns no rows for a malformed id without calling upstream", async () => {
    const json = vi.fn(() => Promise.resolve(hfRow()));
    const ctx = fakeCtx({ json });
    const res = await getOpenSourceModels(ctx, { sort: "downloads", id: "bad id with spaces" });
    expect(res.payload.data).toEqual([]);
    expect(json).not.toHaveBeenCalled();
  });

  it("propagates upstream failures on the list path", async () => {
    const ctx = fakeCtx({ json: () => Promise.reject(new Error("boom")) });
    await expect(getOpenSourceModels(ctx, { sort: "downloads" })).rejects.toThrow(/boom/);
  });
});

describe("news source", () => {
  const docA = rssDoc(
    rssItem("A", "https://example.com/a", "Wed, 02 Sep 2026 10:00:00 GMT") +
      rssItem("B", "https://example.com/b", "Tue, 01 Sep 2026 10:00:00 GMT"),
  );
  const docC = rssDoc(
    rssItem("C", "https://example.com/c", "Thu, 03 Sep 2026 10:00:00 GMT") +
      rssItem("A dup", "https://example.com/a/", "Wed, 02 Sep 2026 10:00:00 GMT"),
  );

  it("merges feeds newest-first, dedupes by link and flags partial when a feed fails", async () => {
    const feeds = rssFeeds.industry;
    const ctx = fakeCtx({
      getFeed: (url: string) => {
        if (url === feeds[0]!.url) return Promise.resolve(docA);
        if (url === feeds[1]!.url) return Promise.resolve(docC);
        return Promise.reject(new Error("down"));
      },
    });
    const res = await getNews(ctx, { category: "industry" });
    expect(res.payload.data.map((i) => i.title)).toEqual(["C", "A", "B"]);
    expect(res.payload.partial).toBe(true);
  });

  it("rejects when every feed in the category fails", async () => {
    const ctx = fakeCtx({ getFeed: () => Promise.reject(new Error("down")) });
    await expect(getNews(ctx, { category: "industry" })).rejects.toThrow(/All 3 feed\(s\) for "industry" failed/);
  });
});

describe("openrouter directory source", () => {
  it("builds the pricing map and reports no gap when every row is priced", async () => {
    const ctx = fakeCtx({ json: () => Promise.resolve({ data: [pricedRow("a/model-a"), pricedRow("b/model-b")] }) });
    const res = await getModelDirectory(ctx);
    expect(res.payload.data.pricing["a/model-a"]).toEqual({ input: 1, output: 2, cacheHit: null, cacheWrite: null });
    expect(res.payload.partial).toBe(false);
  });

  it("rejects a response with no usable pricing", async () => {
    const empty = fakeCtx({ json: () => Promise.resolve({ data: [] }) });
    await expect(getModelDirectory(empty)).rejects.toThrow(/empty pricing/);
  });

  it("rejects a shapeless response without a data array", async () => {
    const shapeless = fakeCtx({ json: () => Promise.resolve({}) });
    await expect(getModelDirectory(shapeless)).rejects.toThrow(/non-array/);
  });
});

describe("openrouter rankings source", () => {
  const rankingRows = [rankRow("b/model-b", 10, 5), rankRow("a/model-a", 100, 50)];

  function orHttp(directoryFails: boolean): unknown {
    return {
      json: (url: string) => {
        if (url.includes("rankings")) return Promise.resolve({ data: rankingRows });
        if (directoryFails) return Promise.reject(new Error("directory down"));
        return Promise.resolve({ data: [pricedRow("a/model-a"), pricedRow("b/model-b")] });
      },
    };
  }

  it("maps rankings with directory pricing attached", async () => {
    const ctx = fakeCtx(orHttp(false));
    const res = await getOpenRouterRankings(ctx);
    expect(res.payload.data.map((m) => m.id)).toEqual(["a/model-a", "b/model-b"]);
    expect(res.payload.data[0]).toMatchObject({
      totalTokens: 150,
      pricing: { input: 1, output: 2, cacheHit: null, cacheWrite: null },
    });
    expect(res.payload.partial).toBe(false);
  });

  it("still serves rankings (partial, unpriced) when the directory leg fails", async () => {
    const ctx = fakeCtx(orHttp(true));
    const res = await getOpenRouterRankings(ctx);
    expect(res.payload.data).toHaveLength(2);
    expect(res.payload.data[0]?.pricing).toBeNull();
    expect(res.payload.partial).toBe(true);
  });

  it("rejects when the rankings leg itself fails", async () => {
    const ctx = fakeCtx({ json: () => Promise.reject(new Error("rankings down")) });
    await expect(getOpenRouterRankings(ctx)).rejects.toThrow(/rankings fetch failed/);
  });
});

describe("releases source", () => {
  it("rejects when both the index and changelog legs fail", async () => {
    const ctx = fakeCtx({
      getRsc: () => Promise.reject(new Error("down")),
      json: () => Promise.reject(new Error("down")),
    });
    await expect(getClosedReleases(ctx)).rejects.toThrow(/both index and changelog failed/);
  });

  it("falls back to the index when the changelog leg fails and surfaces zero usable rows", async () => {
    const lbRow = aaLeaderboardRow({ scores: { "terminalbench-2-1": 0.6, "gpqa-diamond": 0.83 } });
    const ctx = fakeCtx({
      getRsc: (_base: string, path: string) =>
        path.includes("leaderboards")
          ? Promise.resolve(JSON.stringify({ initialModels: [lbRow] }))
          : Promise.reject(new Error("enrich down")),
      json: () => Promise.reject(new Error("directory down")),
    });
    await expect(getClosedReleases(ctx)).rejects.toThrow(/Releases/);
  });
});
