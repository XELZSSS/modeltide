import { beforeEach, describe, expect, it } from "vitest";
import type { ArtificialAnalysisModel } from "@/shared/types";
import { compact } from "./parse/model-compact";
import { parseChangelogModels } from "./parse/changelog";
import { collectReleaseIndex } from "./parse/release-index";
import { parseLeaderboardModels } from "./parse/leaderboard";
import { mapEntry } from "./parse/coding-agents";
import type { AaCodingAgentRow, AaRow, ChangelogModel } from "./wire";
import { toClosedReleases } from "../releases/parse";
import { resetModuleCachesForTests } from "../cache/service";
import { aaLeaderboardRow } from "@/test/fixtures";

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

  const currentModel = (slug: string, name: string, releaseSlug: string) => ({
    id: `${slug}-id`,
    name,
    release: { slug: releaseSlug, name },
  });

  function enrichReleaseRow(releaseSlug: string, releaseName: string, releaseDate: string, creatorName: string) {
    return {
      release: { slug: releaseSlug, name: releaseName },
      releaseDate,
      creator: { slug: creatorName.toLowerCase(), name: creatorName },
    };
  }

  function changelogIndex() {
    return collectReleaseIndex([
      enrichReleaseRow("claude-opus-5-5", "Claude Opus 5.5", "2026-09-21", "Anthropic"),
      enrichReleaseRow("deepseek-v4-1-flash", "DeepSeek V4.1 Flash", "2026-10-17", "DeepSeek"),
    ] as AaRow[]);
  }

  function changelogHtml(models: unknown[]): string {
    return `2:${JSON.stringify({ initialModels: models })}\n`;
  }

  describe("parseChangelogModels", () => {
    it("fails instead of throwing when no row joins the release index", () => {
      const models = [currentModel("mystery-1", "Mystery 1", "mystery-1"), { id: "no-release-id", name: "No Release" }];
      expect(parseChangelogModels(changelogHtml(models), changelogIndex()).ok).toBe(false);
    });

    it("joins leaderboard rows against enrich-derived release dates, skipping deprecated models", () => {
      const models = [
        currentModel("claude-opus-5-5-high", "Claude Opus 5.5 (High)", "claude-opus-5-5"),
        {
          ...currentModel("claude-opus-5-5", "Claude Opus 5.5 (Max, Default Fallback)", "claude-opus-5-5"),
          deprecated: true,
        },
        currentModel("deepseek-v4-1-flash-1017", "DeepSeek V4.1 Flash 1017 (Max)", "deepseek-v4-1-flash"),
      ];
      const parsed = aaUnwrap(parseChangelogModels(changelogHtml(models), changelogIndex()));
      expect(parsed.map((m) => m.slug)).toEqual(["claude-opus-5-5-high-id", "deepseek-v4-1-flash-1017-id"]);
      expect(parsed[1]).toMatchObject({
        releaseSlug: "deepseek-v4-1-flash",
        releaseName: "DeepSeek V4.1 Flash",
        releaseDate: "2026-10-17",
        creatorName: "DeepSeek",
      });
    });
  });

  function leaderboardHtml(rows: unknown[]): string {
    return JSON.stringify({ initialModels: rows });
  }

  describe("parseLeaderboardModels", () => {
    const lbRow = aaLeaderboardRow();

    const leaderboardBody = (rows: unknown[] = [lbRow]) => leaderboardHtml(rows);

    it("normalizes leaderboard rows onto the index shape (release date arrives via enrich)", () => {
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
        parameters: 32,
        is_reasoning: true,
        pricing: { input: 4, output: 20, cacheHit: 0.2, cacheWrite: 5 },
        speed: { median_output_speed: 146.5, time_to_first_token: 3.2, time_to_first_answer_token: 8.4 },
      });
      expect(compact(first).release_date).toBeNull();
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
          leaderboardHtml([lbRow, { ...lbRow, id: "old-1", deprecated: true }, { id: "", name: "" }]),
        ),
      );
      expect(rows.map((r) => r.slug)).toEqual(["claude-opus-5-5-high-id"]);
    });

    it("fails when the initialModels prop is missing or not the model matrix", () => {
      const payload = JSON.stringify({ initialModels: [] });
      expect(parseLeaderboardModels(`2:${JSON.stringify(payload)}\n`).ok).toBe(false);
      expect(parseLeaderboardModels(leaderboardHtml([{ id: "a", name: "A", release: { slug: "a" } }])).ok).toBe(false);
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
