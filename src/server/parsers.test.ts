import { beforeEach, describe, expect, it } from "vitest";
import type { ArtificialAnalysisModel, OpenSourceModelEntry } from "@/shared/types";
import { compact } from "./aa/parse/model-compact";
import { parseChangelogModels } from "./aa/parse/changelog";
import { parseLeaderboardModels } from "./aa/parse/leaderboard";
import { mapEntry } from "./aa/parse/coding-agents";
import type { AaCodingAgentRow, ChangelogModel } from "./aa/wire";
import { toClosedReleases } from "./releases/parse";
import { decodeEntities } from "./formats/html-entities";
import { parseFeed as parseFeedResult } from "./formats/rss-feed-parser";
import { capItems } from "./formats/feed-cap";
import { parseRscPayload, parseRscPayloads } from "./formats/rsc-parser";
import { findLongestData } from "./formats/rsc-data";
import { findMarkerValue } from "./formats/rsc-text";
import { keepOpenSourceRanking, mapListModel, mapModel } from "./huggingface/parse";
import { LicenseDropTally } from "./huggingface/license-tally";
import { creatorFromSlug } from "./openrouter/naming";
import { mapModels } from "./openrouter/parse-rankings";
import { parseDirectoryRows, type PricingEntry } from "./openrouter/parse-directory";
import { isOrDirectoryRow, isOrRankingRow, type OrRankingRow } from "./openrouter/wire";
import type { MetaLookup, RankingScanStats } from "./openrouter/aggregate";
import { resetModuleCachesForTests } from "./cache/service";

describe("aa-parse", () => {
  beforeEach(() => resetModuleCachesForTests());

  function aaUnwrap<T>(res: { ok: true; data: T } | { ok: false; error: string }): T {
    if (!res.ok) throw new Error(res.error);
    return res.data;
  }

  function rawModel(over: Record<string, unknown> = {}): Record<string, unknown> {
    return {
      id: "m1",
      slug: "m1",
      pageSlug: "gpt-6-1-sol",
      name: "GPT-6.1 Sol (Max)",
      intelligenceIndex: 80,
      isOpenWeights: false,
      isReasoning: true,
      creator: { name: "OpenAI", color: "#000000" },
      analystAgent: 0.72,
      terminalBench21: 0.8,
      terminalbenchHard: 0.7,
      terminalBench41: 0.9,
      terminalBench40: 0.5,
      frontierphysics: 0.4,
      scicode: 0.6,
      price1mInputTokens: 1.5,
      price1mOutputTokens: 6,
      cacheHitPrice: 0.75,
      outputSpeed: 120,
      releaseDate: "2026-09-22",
      inputModalityText: true,
      outputModalityText: true,
      omniscience: 0.9,
      omniscienceBreakdown: { accuracy: 0.88, attemptRate: 0.7, hallucinationRate: 0.1 },
      ...over,
    };
  }

  type CompactReader = (m: ArtificialAnalysisModel) => unknown;

  const COMPACT_QUIRKS: [string, Record<string, unknown>, CompactReader, unknown][] = [
    [
      "keeps the GDPval Elo instead of inventing a percentage",
      { gdpval: 1586.76 },
      (m) => m.benchmarks?.gdpval,
      1586.76,
    ],
    ["accepts the itBenchSre spelling", { itBenchSre: 0.44 }, (m) => m.benchmarks?.itbench_sre, 0.44],
    [
      "drops coding when no sub-score is present",
      { terminalBench21: null, scicode: null },
      (m) => m.coding_index,
      null,
    ],
  ];

  describe("compact", () => {
    it("projects the raw upstream record onto the public model shape", () => {
      expect(compact(rawModel())).toMatchObject({
        id: "m1",
        slug: "gpt-6-1-sol",
        name: "GPT-6.1 Sol (Max)",
        model_creators: { name: "OpenAI", color: "#000000", logo: null },
        intelligence_index: 80,
        is_reasoning: true,
        is_open_weights: false,
        agentic_index: 72,
        coding_index: 70,
        release_date: "2026-09-22",
        pricing: { input: 1.5, output: 6, cacheHit: 0.75, cacheWrite: null },
        speed: { median_output_speed: 120 },
      });
      expect(compact(rawModel()).omniscience_breakdown?.total).toEqual({
        accuracy: 0.88,
        attempt_rate: 0.7,
        hallucination_rate: 0.1,
        omniscience: 0.9,
      });
      expect(compact(rawModel()).benchmarks).toMatchObject({
        terminalbench_v2_1: 0.8,
        terminalbench_hard: 0.7,
        terminalbench_v4_1: 0.9,
        terminalbench_v4_0: 0.5,
        frontierphysics: 0.4,
        omniscience: 0.9,
      });
    });

    it.each(COMPACT_QUIRKS)("%s", (_label, over, read, expected) => {
      expect(read(compact(rawModel(over)))).toBe(expected);
    });
  });

  describe("mapEntry (coding agents)", () => {
    const base: AaCodingAgentRow = {
      id: "9983e10d68576074ad63407d0ca81e4b",
      agentName: "Claude Code",
      model: { release: { shortName: "Claude Sonnet 5.5 (max with fallback)" } },
      agentCreator: { name: "Anthropic" },
      indexScore: 0.593,
    };

    it("maps the agent, its creator, the model it drove and the index on AA's 0-100 scale", () => {
      const entry = mapEntry(base);
      expect(entry).toMatchObject({
        id: "9983e10d68576074ad63407d0ca81e4b",
        agent: "Claude Code",
        creator: "Anthropic",
        model: "Claude Sonnet 5.5 (max with fallback)",
      });
      expect(entry?.score).toBeCloseTo(59.3, 10);
      expect(mapEntry({ ...base, indexScore: 59.3 })).toBeNull();
      expect(mapEntry({ ...base, agentName: null })).toBeNull();
      expect(mapEntry({ ...base, model: { id: "m" } })).toMatchObject({ agent: "Claude Code", model: null });
    });
  });

  function clModel(over: Partial<ChangelogModel> = {}): ChangelogModel {
    return {
      slug: "claude-opus-5-5-high",
      name: "Claude Opus 5.5 (High)",
      releaseSlug: "claude-opus-5-5",
      releaseName: "Claude Opus 5.5",
      releaseDate: "2026-09-21",
      creatorName: "Anthropic",
      ...over,
    };
  }

  const ANTHROPIC_CREATOR = { slug: "anthropic", name: "Anthropic", logo: "/img/logos/anthropic.svg" };
  const currentModel = (slug: string, name: string, releaseSlug: string) => ({
    id: `${slug}-id`,
    name,
    release: { slug: releaseSlug, name },
  });
  const claudeOpusRelease = (deprecated: boolean) => ({
    slug: "claude-opus-5-5",
    name: "Claude Opus 5.5",
    deprecated,
    releaseDate: "2026-09-21",
    creator: ANTHROPIC_CREATOR,
  });

  function changelogReleases(): unknown[] {
    return [
      claudeOpusRelease(true),
      {
        slug: "deepseek-v4-1-flash",
        name: "DeepSeek V4.1 Flash",
        deprecated: false,
        releaseDate: "2026-10-17",
        creator: { slug: "deepseek", name: "DeepSeek", logo: "/img/logos/deepseek.svg" },
      },
    ];
  }

  function changelogHtml(): string {
    const models = [
      currentModel("claude-opus-5-5-high", "claude-opus-5-5-high", "claude-opus-5-5"),
      currentModel("claude-opus-5-5", "Claude Opus 5.5 (Max, Default Fallback)", "claude-opus-5-5"),
      currentModel("deepseek-v4-1-flash-1017", "deepseek-v4-1-flash-1017", "deepseek-v4-1-flash"),
    ];
    return `2:${JSON.stringify({ releases: changelogReleases(), initialModels: models })}\n`;
  }

  describe("parseChangelogModels", () => {
    it("skips model rows without a release object instead of throwing", () => {
      const models = [
        currentModel("claude-opus-5-5-high", "claude-opus-5-5-high", "claude-opus-5-5"),
        { id: "no-release-id", name: "No Release" },
      ];
      const html = `2:${JSON.stringify({ releases: changelogReleases(), initialModels: models })}\n`;
      expect(parseChangelogModels(html).ok).toBe(false);
    });

    it("extracts nested release references from the leaderboard flight payload, skipping deprecated releases", () => {
      const models = aaUnwrap(parseChangelogModels(changelogHtml()));
      expect(models).toHaveLength(1);
      expect(models[0]).toMatchObject({
        slug: "deepseek-v4-1-flash-1017-id",
        releaseSlug: "deepseek-v4-1-flash",
        releaseName: "DeepSeek V4.1 Flash",
        releaseDate: "2026-10-17",
        creatorName: "DeepSeek",
      });
    });
  });

  function leaderboardHtml(rows: unknown[], releases: unknown[]): string {
    return JSON.stringify({ releases, initialModels: rows });
  }

  describe("parseLeaderboardModels", () => {
    const releases = [claudeOpusRelease(false)];
    const lbRow = {
      id: "claude-opus-5-5-high-id",
      release: { slug: "claude-opus-5-5", name: "Claude Opus 5.5" },
      name: "Claude Opus 5.5 (High)",
      shortName: "Opus 5.5 (high)",
      deprecated: false,
      isReasoning: true,
      isOpenWeights: false,
      parameters: 32,
      modelCreatorName: "Anthropic",
      modelCreatorColor: "#cc785c",
      intelligenceIndex: 57.6,
      omniscience: 46.4,
      price1mInputTokens: 4,
      price1mOutputTokens: 20,
      cacheHitPrice: 0.2,
      cacheWritePrice: 5,
      outputSpeed: 146.5,
      timeToFirstToken: 3.2,
      timeToFirstAnswerToken: 8.4,
      scores: {
        "terminalbench-2-1": 0.6,
        "terminalbench-4-0": 0.55,
        frontierphysics: 0.45,
        "gpqa-diamond": 0.83,
        "gdpval-aa-normalized": 1586.76,
        "aa-analyst-agent": 0.72,
        "omniscience-accuracy": 0.66,
        "omniscience-non-hallucination": 0.414,
      },
    };

    const leaderboardBody = (rows: unknown[] = [lbRow]) => leaderboardHtml(rows, releases);

    it("normalizes leaderboard rows onto the index shape and joins the release date", () => {
      const rows = aaUnwrap(parseLeaderboardModels(leaderboardBody()));
      expect(rows).toHaveLength(1);
      const first = rows[0]!;
      expect(compact(first)).toMatchObject({
        id: "claude-opus-5-5-high-id",
        slug: "claude-opus-5-5",
        name: "Claude Opus 5.5 (High)",
        short_name: "Opus 5.5 (high)",
        model_creators: { name: "Anthropic", color: "#cc785c", logo: null },
        intelligence_index: 57.6,
        agentic_index: 72,
        release_date: "2026-09-21",
        parameters: 32,
        is_reasoning: true,
        pricing: { input: 4, output: 20, cacheHit: 0.2, cacheWrite: 5 },
        speed: { median_output_speed: 146.5, time_to_first_token: 3.2, time_to_first_answer_token: 8.4 },
      });
      expect(compact(first).benchmarks).toMatchObject({
        terminalbench_v2_1: 0.6,
        terminalbench_v4_0: 0.55,
        frontierphysics: 0.45,
        gpqa: 0.83,
      });
      expect(compact(first).benchmarks?.gdpval).toBe(1586.76);
      const total = compact(first).omniscience_breakdown?.total;
      expect(total?.accuracy).toBe(0.66);
      expect(total?.attempt_rate).toBeNull();
      expect(total?.hallucination_rate).toBeCloseTo(0.586, 10);
      expect(total?.omniscience).toBe(46.4);
    });

    it("keeps rows that have no release object instead of throwing", () => {
      const rows = aaUnwrap(parseLeaderboardModels(leaderboardBody([{ ...lbRow, release: undefined }])));
      expect(rows).toHaveLength(1);
      expect(compact(rows[0]!).release_date).toBeNull();
    });

    it("drops deprecated rows and rows without a usable identity", () => {
      const rows = aaUnwrap(
        parseLeaderboardModels(
          leaderboardHtml([lbRow, { ...lbRow, id: "old-1", deprecated: true }, { id: "", name: "" }], releases),
        ),
      );
      expect(rows.map((r) => r.slug)).toEqual(["claude-opus-5-5-high-id"]);
    });

    it("fails when the initialModels prop is missing or not the model matrix", () => {
      const payload = JSON.stringify({ releases, initialModels: [] });
      expect(parseLeaderboardModels(`2:${JSON.stringify(payload)}\n`).ok).toBe(false);
      expect(
        parseLeaderboardModels(leaderboardHtml([{ id: "a", name: "A", release: { slug: "a" } }], releases)).ok,
      ).toBe(false);
    });
  });

  describe("toClosedReleases", () => {
    it("keeps one row per variant, newest release first", () => {
      const deepseekRelease = {
        releaseSlug: "deepseek-v4-1-flash-1017",
        releaseName: "DeepSeek V4.1 Flash 1017",
        releaseDate: "2026-10-17",
        creatorName: "DeepSeek",
      };
      const entries = toClosedReleases(
        [
          clModel(),
          clModel({ slug: "claude-opus-5-5", name: "Claude Opus 5.5 (Max, Default Fallback)" }),
          clModel({ slug: "deepseek-v4-1-flash-1017", name: "DeepSeek V4.1 Flash 1017 (Max)", ...deepseekRelease }),
          clModel({
            slug: "deepseek-v4-1-flash-1017-non-reasoning",
            name: "DeepSeek V4.1 Flash 1017 (Non-reasoning)",
            ...deepseekRelease,
          }),
          clModel({
            slug: "mystery-1",
            name: "Mystery 1",
            releaseSlug: "mystery-1",
            releaseName: "Mystery 1",
            releaseDate: "2025-06-01",
            creatorName: "Some New Lab",
          }),
        ],
        "https://artificialanalysis.ai",
      );
      expect(entries.map((e) => e.id)).toEqual([
        "deepseek-v4-1-flash-1017",
        "deepseek-v4-1-flash-1017-non-reasoning",
        "claude-opus-5-5-high",
        "claude-opus-5-5",
        "mystery-1",
      ]);
      expect(entries.filter((e) => e.releaseDate === "2026-10-17").map((e) => e.model)).toEqual([
        "DeepSeek V4.1 Flash 1017 (Max)",
        "DeepSeek V4.1 Flash 1017 (Non-reasoning)",
      ]);
      const claude = entries.find((e) => e.id === "claude-opus-5-5-high")!;
      expect(claude).toMatchObject({
        model: "Claude Opus 5.5 (High)",
        provider: "Anthropic",
        releaseDate: "2026-09-21",
        link: "https://artificialanalysis.ai/models/claude-opus-5-5",
      });
    });
  });
});

describe("formats-parsers", () => {
  function formatsUnwrap<T>(res: { ok: true; data: T } | { ok: false; error: string }): T {
    if (!res.ok) throw new Error(res.error);
    return res.data;
  }

  function readFeed(xml: string, url = "https://x.example/feed") {
    return formatsUnwrap(parseFeedResult(xml, url));
  }

  const rss = (items: string) =>
    `<?xml version="1.0"?><rss version="2.0"><channel><title>T</title>${items}</channel></rss>`;
  const rssItem = (inner: string) => `<item>${inner}</item>`;
  const rssFeed = (...inners: string[]) => rss(inners.map(rssItem).join(""));
  const atom = (entries: string) =>
    `<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"><title>T</title>${entries}</feed>`;
  const atomEntry = (inner: string) => `<entry>${inner}</entry>`;

  describe("capItems", () => {
    const manyItems = (count: number) =>
      Array.from({ length: count }, (_, i) => `<item><title>t${i}</title></item>`).join("");

    it.each([
      ["keeps the first `keep` items and reuses the document's own tail", rss(manyItems(200)), "</channel></rss>"],
      [
        "caps a namespaced container with a comment and CRLF tail",
        `<rss:rss><rss:channel><title>T</title>${manyItems(200)}</rss:channel>\r\n<!--f--></rss:rss>`,
        "\r\n<!--f--></rss:rss>",
      ],
    ])("%s", (_label, xml, tail) => {
      const capped = capItems(xml, 120);
      expect(capped.split("</item>")).toHaveLength(121);
      expect(capped.endsWith(tail)).toBe(true);
    });

    it("does not count a closer carried inside a CDATA body", () => {
      const body = `<item><description><![CDATA[${manyItems(50)}]]></description></item>`;
      const capped = capItems(rss(body + manyItems(200)), 120);
      expect(capped).toContain("<title>t118</title>");
      expect(capped).not.toContain("<title>t119</title>");
      expect(capped.endsWith("</channel></rss>")).toBe(true);
    });
  });

  const oversizedLine = (inner: string) => `1:{"pad":"${"x".repeat(2 * 1024 * 1024 + 16)}",${inner}}\n`;

  describe("decodeEntities", () => {
    it.each([
      ["AT&amp;T", "AT&T"],
      ["&#x41;", "A"],
      ["&constructor;", "&constructor;"],
    ])("decodeEntities(%s) -> %s", (input, expected) => {
      expect(decodeEntities(input)).toBe(expected);
    });
  });

  describe("findMarkerValue", () => {
    const valueAt = (line: string, marker: string): number | null => findMarkerValue(line, `"${marker}"`);

    it.each([" ", "\u00a0"])("treats %j as the whitespace trimStart skips around the colon", (ws) => {
      expect(valueAt(`{"m"${ws}:[]}`, "m")).not.toBeNull();
      expect(valueAt(`{"m":${ws}[]}`, "m")).not.toBeNull();
    });

    it("rejects a character trimStart does not skip and a key that only mentions the marker", () => {
      expect(valueAt('{"m"\u00b7:[]}', "m")).toBeNull();
      expect(valueAt('{"x":["m"]}', "m")).toBeNull();
    });
  });

  describe("parseRscPayload", () => {
    const byInitialModels = (tree: unknown) =>
      (tree as { tree?: { initialModels?: { id: string }[] } })?.tree?.initialModels ?? null;

    it("resolves the marker from decimal, hex-prefixed and c: chunk flight lines", () => {
      expect(
        formatsUnwrap(
          parseRscPayload<{ id: string }>(
            '0:{"$a":1}\n1:{"tree":{"initialModels":[{"id":"x"}]}}\n',
            "initialModels",
            byInitialModels,
          ),
        ),
      ).toEqual([{ id: "x" }]);
      expect(
        formatsUnwrap(
          parseRscPayload<{ id: string }>(
            '0:{"$a":1}\n2E:{"tree":{"initialModels":[{"id":"u"}]}}\n',
            "initialModels",
            byInitialModels,
          ),
        ),
      ).toEqual([{ id: "u" }]);
      expect(
        formatsUnwrap(
          parseRscPayload<{ slug: string }>(
            '0:{"$a":1}\nc:["$","$L5",null,{"models":[{"slug":"gpt-6-1-sol"}]}]\n1:{"ignore":true}\n',
            "models",
            (tree) => findLongestData<{ slug: string }>(tree, "models"),
          ),
        ),
      ).toEqual([{ slug: "gpt-6-1-sol" }]);
    });
  });

  describe("parseRscPayloads", () => {
    const pick = (tree: unknown) => {
      const r = tree as Record<string, { v: number }[] | undefined>;
      return r.alpha ?? r.beta ?? null;
    };

    it("resolves each marker against its own line", () => {
      const body = '1:{"alpha":[{"v":1}]}\n2:{"beta":[{"v":2}]}\n';
      expect(formatsUnwrap(parseRscPayloads<{ v: number }>(body, ["alpha", "beta"], pick))).toEqual([
        [{ v: 1 }],
        [{ v: 2 }],
      ]);
    });

    it("resolves a marker behind a multi-MB sibling string via the balanced fallback", () => {
      const out = formatsUnwrap(
        parseRscPayload<{ v: number }>(oversizedLine('"alpha":[{"v":1}]'), "alpha", (tree) => {
          return (tree as { alpha?: { v: number }[] }).alpha ?? null;
        }),
      );
      expect(out).toEqual([{ v: 1 }]);
    });
  });

  describe("parseFeed", () => {
    it("extracts the alternate link when an Atom entry has multiple links", () => {
      const items = readFeed(
        atom(
          atomEntry(
            `<title>E1</title><link rel="self" href="https://x.example/self"/><link rel="alternate" type="text/html" href="https://x.example/post-1"/><id>e1</id><updated>2026-08-01T00:00:00Z</updated>`,
          ),
        ),
      );
      expect(items).toHaveLength(1);
      expect(items[0]?.link).toBe("https://x.example/post-1");
    });

    it("drops entries that expose no usable link", () => {
      const items = readFeed(
        rssFeed(`<title>Only Title</title>`, `<title>Keep</title><link>https://y.example/keep</link>`),
      );
      expect(items).toHaveLength(1);
      expect(items[0]?.title).toBe("Keep");
    });

    it("returns a failure result on garbage feeds instead of throwing", () => {
      const res = parseFeedResult("not xml at all <>>>", "https://y.example/feed");
      expect(res.ok).toBe(false);
      expect(res.ok ? "" : res.error).toMatch(/Unrecognized|Unparseable/);
    });

    it("decodes entities once, strips tags and truncates abusive titles", () => {
      const [linked] = readFeed(rssFeed(`<title>A</title><link>https://y.example/a?b=1&amp;c=2&amp;amp;d=3</link>`));
      expect(linked?.link).toBe("https://y.example/a?b=1&c=2&amp;d=3");

      const longTitle = `A${"x".repeat(500)}`;
      const [tagged] = readFeed(
        rssFeed(`<title><![CDATA[<p>${longTitle}</p>]]></title><link>https://y.example/a</link>`),
      );
      expect(tagged?.title.length).toBeLessThanOrEqual(300);

      const [entityTagged] = readFeed(
        rssFeed(`<title>&lt;script&gt;alert(1)&lt;/script&gt;Real News</title><link>https://y.example/a</link>`),
      );
      expect(entityTagged?.title).toBe("Real News");
    });
    it("caps a long feed at the per-feed item limit through the full parse path", () => {
      const items = Array.from({ length: 200 }, (_, i) =>
        rssItem(`<title>t${i}</title><link>https://y.example/${i}</link>`),
      ).join("");
      const parsed = readFeed(rss(items));
      expect(parsed).toHaveLength(30);
      expect(parsed[0]?.title).toBe("t0");
      expect(parsed[29]?.title).toBe("t29");
    });

    it("never surfaces content:encoded bodies in parsed items", () => {
      const marker = "ENCODED-BODY-MARKER-9182";
      const parsed = readFeed(
        rssFeed(
          `<title>One</title><link>https://y.example/one</link><description>short</description><content:encoded><![CDATA[${marker}]]></content:encoded>`,
        ),
      );
      expect(parsed).toHaveLength(1);
      expect(JSON.stringify(parsed)).not.toContain(marker);
    });
  });

  describe("feed guard", () => {
    it("does not expand entities and rejects documents that are not feeds", () => {
      expect(parseFeedResult(`<?xml?><!DOCTYPE foo [<!ENTITY x "y">]><rss/>`, "https://x").ok).toBe(false);
    });
  });
});

describe("hf-parse", () => {
  const RECORDED_TAG_LISTS: string[][] = [[], ["other"], ["made-up-lab-license"]];

  function hfRow(overrides: Partial<Record<string, unknown>> = {}): Record<string, unknown> {
    return {
      _id: "68a1b2c3d4e5f6a7b8c9d0e1",
      id: "acme/model-7b",
      author: "acme",
      downloads: 1234567,
      likes: 890,
      tags: ["license:apache-2.0", "text-generation"],
      pipeline_tag: "text-generation",
      createdAt: "2025-06-01T00:00:00.000Z",
      lastModified: "2026-04-19T08:00:00.000Z",
      ...overrides,
    };
  }

  type FieldCase = [
    title: string,
    overrides: Partial<Record<string, unknown>>,
    read: (entry: OpenSourceModelEntry) => unknown,
    expected: unknown,
  ];

  const FIELD_CASES: FieldCase[] = [
    [
      "prefers the open licence tag over an unknown one",
      { tags: ["license:unknown", "license:mit"] },
      (e) => e.license,
      "mit",
    ],
    ["falls back to the id prefix when the author is missing", { author: null }, (e) => e.author, "acme"],
    ["zeroes a negative download count", { downloads: -5, likes: "12" }, (e) => e.downloads, 0],
  ];

  describe("mapListModel", () => {
    it("maps a live HF list row onto the ranking entry shape", () => {
      const entry = mapListModel(hfRow());
      expect(entry).toMatchObject({
        id: "acme/model-7b",
        author: "acme",
        downloads: 1234567,
        likes: 890,
        license: "apache-2.0",
        task: "text-generation",
      });
      expect(entry?.createdAt).toBe("2025-06-01T00:00:00.000Z");
      expect(entry?.tags).toBeUndefined();
    });

    it.each(FIELD_CASES)("%s", (_title, overrides, read, expected) => {
      expect(read(mapListModel(hfRow(overrides)) as OpenSourceModelEntry)).toBe(expected);
    });

    it("rejects non-objects and unusable ids", () => {
      expect(mapListModel(null)).toBeNull();
      expect(mapListModel(hfRow({ id: "n/a" }))).toBeNull();
      expect(mapListModel(hfRow({ id: 7 }))).toBeNull();
    });
  });

  describe("mapModel", () => {
    it("keeps tags on the directory variant", () => {
      const entry = mapModel(hfRow({ tags: ["license:mit", "language:zh"] }));
      expect(entry).toMatchObject({ id: "acme/model-7b", license: "mit" });
      expect(entry?.tags).toEqual(["license:mit", "language:zh"]);
    });
  });

  describe("LicenseDropTally + keepOpenSourceRanking", () => {
    it("counts licenceless, non-open and downloadless drops and gates the ranking", () => {
      const tally = new LicenseDropTally();
      for (const tags of RECORDED_TAG_LISTS) tally.record(tags, null);
      expect(tally.drops()).toEqual({
        withoutTag: 1,
        declaredNonOpen: 2,
        unknownTags: ["made-up-lab-license"],
        noDownloads: 0,
      });

      expect(keepOpenSourceRanking({ downloads: 1 }, tally)).toBe(true);
      expect(keepOpenSourceRanking({ downloads: 0 }, tally)).toBe(false);
      expect(keepOpenSourceRanking({ downloads: Number.NaN }, tally)).toBe(false);
      expect(tally.drops().noDownloads).toBe(2);
    });
  });
});

describe("parse-rankings", () => {
  beforeEach(() => resetModuleCachesForTests());

  type RankTestRow = OrRankingRow & { rankingMetricValue?: number };

  function rankRow(over: Partial<RankTestRow> = {}): RankTestRow {
    return {
      date: "2026-08-01",
      model_permaslug: "openai/gpt-6-1-sol-20260922",
      variant: "std",
      variant_permaslug: "openai/gpt-6-1-sol-20260922",
      total_completion_tokens: 50,
      total_prompt_tokens: 100,
      count: 2,
      change: 1,
      ...over,
    };
  }

  function rankSameSlugRow(modelPermaslug: string, over: Partial<RankTestRow> = {}): RankTestRow {
    return rankRow({ model_permaslug: modelPermaslug, variant_permaslug: modelPermaslug, ...over });
  }

  function rankMetricRow(modelPermaslug: string, promptTokens: number, rankingMetricValue?: number): RankTestRow {
    return rankSameSlugRow(modelPermaslug, {
      total_prompt_tokens: promptTokens,
      total_completion_tokens: 0,
      rankingMetricValue,
    });
  }

  const FREE_PRICING: PricingEntry = { input: 0, output: 0, cacheHit: 0, cacheWrite: 0 };

  const pricing = new Map<string, PricingEntry>([
    ["openai/gpt-6-1-sol-20260922", { input: 1, output: 2, cacheHit: 0.5, cacheWrite: 1.5 }],
  ]);

  const noPricing = new Map<string, PricingEntry>();
  const freePricing = new Map<string, PricingEntry>([["a/b", FREE_PRICING]]);

  function emptyStats(): RankingScanStats {
    return { validRows: 0, expiredRows: 0 };
  }

  function metaWith(entries: Record<string, { expiresAt: string }>): MetaLookup {
    return entries as unknown as MetaLookup;
  }

  const retiredOldModel = metaWith({ "old-model": { expiresAt: "2020-01-01" } });

  describe("creatorFromSlug", () => {
    it.each([
      ["openai/gpt-6-1-sol-20260922", "OpenAI"],
      ["z-ai/glm-5", "Z.ai"],
      ["text-embedding-3-large", "Unknown"],
    ])("creatorFromSlug(%s) -> %s", (slug, expected) => {
      expect(creatorFromSlug(slug)).toBe(expected);
    });
  });

  describe("mapModels", () => {
    it("aggregates rows by permaslug: dominant variant and pricing, newest change", () => {
      const models = mapModels(
        [
          rankRow(),
          rankRow({ date: "2026-08-02", total_prompt_tokens: 10, change: null }),
          rankRow({
            date: "2026-08-03",
            variant: "batch",
            variant_permaslug: "openai/gpt-6-1-sol-20260922:batch",
            total_prompt_tokens: 0,
            total_completion_tokens: 0,
            count: 0,
            change: -0.9,
          }),
        ],
        pricing,
      );
      expect(models).toHaveLength(1);
      expect(models[0]).toMatchObject({
        id: "openai/gpt-6-1-sol-20260922",
        name: "GPT 6 1 SOL 20260922",
        creator: "OpenAI",
        variant: "std",
        promptTokens: 110,
        completionTokens: 100,
        totalTokens: 210,
        requestCount: 4,
        change: -90,
        pricing: pricing.get("openai/gpt-6-1-sol-20260922"),
      });
      expect(models[0]!.isFree).toBe(false);

      const [free] = mapModels([rankSameSlugRow("a/b")], freePricing);
      expect(free).toMatchObject({ pricing: FREE_PRICING, isFree: true });
      const [unpriced] = mapModels([rankSameSlugRow("c/d")], noPricing);
      expect(unpriced).toMatchObject({ pricing: null, isFree: false });
    });

    it("ranks by the upstream metric, not by the summed window total", () => {
      const models = mapModels(
        [
          rankMetricRow("a/window", 500, 400),
          rankSameSlugRow("a/window", {
            variant_permaslug: "a/window:batch",
            date: "2026-07-20",
            total_prompt_tokens: 500,
            total_completion_tokens: 0,
            rankingMetricValue: 600,
          }),
          rankMetricRow("b/day", 700, 700),
        ],
        noPricing,
      );
      expect(models.map((m) => m.id)).toEqual(["b/day", "a/window"]);
      expect(models.map((m) => m.totalTokens)).toEqual([700, 1000]);
    });
  });

  describe("mapModels retirement accounting", () => {
    it("drops retired models, keeps the surviving order and counts the drop", () => {
      const stats = emptyStats();
      const rows = [rankSameSlugRow("old-model"), rankSameSlugRow("live-model"), rankSameSlugRow("other-model")];
      expect(mapModels(rows, noPricing, stats, retiredOldModel).map((model) => model.id)).toEqual([
        "live-model",
        "other-model",
      ]);
      expect(stats.validRows).toBe(3);
      expect(stats.expiredRows).toBe(1);
    });
  });
});

describe("parse-directory", () => {
  beforeEach(() => resetModuleCachesForTests());

  const pricedRow = (id: string, prompt: string, completion: string, cacheRead: string, cacheWrite: string) => ({
    id,
    pricing: { prompt, completion, input_cache_read: cacheRead, input_cache_write: cacheWrite },
  });

  const NOT_APPLICABLE = "-1";

  describe("parseDirectoryRows", () => {
    it("scales legs to per-million, nulls the -1 sentinels and mirrors a variant id onto its canonical slug", () => {
      const { entry } = parseDirectoryRows([
        pricedRow("acme/dynamic-model", "0.000001", "0.000002", NOT_APPLICABLE, NOT_APPLICABLE),
        pricedRow("acme/cached-model", "0.000003", "0.000015", "0.0000003", "0.00000375"),
      ]);
      expect(entry.pricing["acme/dynamic-model"]).toEqual({ input: 1, output: 2, cacheHit: null, cacheWrite: null });
      expect(entry.pricing["acme/cached-model"]).toEqual({ input: 3, output: 15, cacheHit: 0.3, cacheWrite: 3.75 });

      const mirrored = parseDirectoryRows([
        {
          id: "acme/model-2:free",
          canonical_slug: "acme/model-2-20260910",
          pricing: { prompt: "0", completion: "0" },
        },
      ]).entry;
      const free = { input: 0, output: 0, cacheHit: null, cacheWrite: null };
      expect(mirrored.pricing["acme/model-2:free"]).toEqual(free);
      expect(mirrored.pricing["acme/model-2-20260910:free"]).toEqual(free);
    });
  });
});

describe("or-wire", () => {
  describe("isOrRankingRow", () => {
    it("requires a string permaslug and does not require the numeric fields", () => {
      expect(isOrRankingRow({ model_permaslug: "openai/gpt-6-1-sol-20260922" })).toBe(true);
      expect(isOrRankingRow({ model_permaslug: "a/b", total_prompt_tokens: null })).toBe(true);
      expect(isOrRankingRow({})).toBe(false);
      expect(isOrRankingRow({ model_permaslug: 42 })).toBe(false);
      expect(isOrRankingRow("openai/gpt-6-1-sol-20260922")).toBe(false);
    });
  });

  describe("isOrDirectoryRow", () => {
    it("requires an id and a pricing object", () => {
      expect(isOrDirectoryRow({ id: "openai/gpt-6-1-sol-20260922", pricing: {} })).toBe(true);
      expect(isOrDirectoryRow({ id: "openai/gpt-6-1-sol-20260922" })).toBe(false);
      expect(isOrDirectoryRow({ id: "openai/gpt-6-1-sol-20260922", pricing: null })).toBe(false);
      expect(isOrDirectoryRow({ pricing: {} })).toBe(false);
    });
  });
});
