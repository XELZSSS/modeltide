import { describe, expect, it } from "vitest";
import { matchRoutes } from "react-router";
import { PATHS } from "@/client/router/paths";
import type { OpenSourceModelEntry } from "@/shared/types";
import { openSourceRow } from "@/test/fixtures";
import { filterByTerm, fuzzyHit, matchFolded, preparedFieldsFor } from "./match";
import { collect, defineSource, detailLink, rankSearchHits } from "./search-rank";
import type { SearchResult } from "./types";

interface Row {
  id: string;
  name: string;
  provider: string | null;
}

const fieldsOf = (row: Row) => [row.name, row.provider];
const nameOnly = (row: { name: string }) => [row.name];

const preparedName = (name: string) => preparedFieldsFor({ name }, nameOnly);

const FOLDED = ["gpt-6.1 sol (max)", "claude opus 5.5", "glm 5.3 flash"];

const ROWS: Row[] = [
  { id: "a", name: "GPT-6.1 Sol (Max)", provider: "OpenAI" },
  { id: "b", name: "Claude Opus 5.5", provider: "Anthropic" },
  { id: "c", name: "GLM 5.3 Flash", provider: null },
];

const idsFor = (term: string) => filterByTerm(ROWS, term, fieldsOf).map((row) => row.id);

const ROUTE_SHAPE = [{ path: PATHS.home, children: [{ index: true }, { path: PATHS.modelDetail }] }];

function rankRow(id: string, author: string | null = null): OpenSourceModelEntry {
  return openSourceRow({ id, author });
}

function sourceOf(entries: readonly OpenSourceModelEntry[]) {
  return defineSource(
    entries,
    (model) => [model.id, model.author],
    (model): SearchResult => ({
      id: model.id,
      name: model.id,
      source: "openSourceRankings",
      score: null,
      scoreLabel: null,
      provider: model.author,
      link: detailLink("openSourceRankings", model.id),
    }),
  );
}

function hit(name: string, source: SearchResult["source"], match: number, score: number | null = null) {
  return {
    result: { id: name.toLowerCase(), name, source, score, scoreLabel: null, provider: null, link: `/model/${name}` },
    match,
  };
}

type CollectCase = [title: string, ids: string[], needle: string, hits: [id: string, match: number][]];

const COLLECT_CASES: CollectCase[] = [
  [
    "ranks an exact hit above a prefix hit from the same source",
    ["glm-5.3", "glm-5.3-flash"],
    "glm-5.3",
    [
      ["glm-5.3", 4],
      ["glm-5.3-flash", 3],
    ],
  ],
  ["falls back to fuzzy hits only after the exact pass", ["sonnet"], "sonet", [["sonnet", 1]]],
];

describe("match", () => {
  describe("matchFolded", () => {
    it.each([
      { title: "scores an exact hit highest", needle: "gpt-6.1 sol (max)", expected: { matched: true, score: 4 } },
      { title: "scores a prefix hit below an exact one", needle: "claude", expected: { matched: true, score: 3 } },
      { title: "scores a substring hit lowest", needle: "5.3", expected: { matched: true, score: 2 } },
      {
        title: "reports no match when no field contains the needle",
        needle: "gemini",
        expected: { matched: false, score: 0 },
      },
    ])("$title", ({ needle, expected }) => {
      expect(matchFolded(FOLDED, needle)).toEqual(expected);
    });
  });

  describe("filterByTerm", () => {
    it("matches every field case-insensitively and returns the input untouched for a blank term", () => {
      expect(filterByTerm(ROWS, "   ", fieldsOf)).toBe(ROWS);
      expect(idsFor("openai")).toEqual(["a"]);
      expect(idsFor("CLAUDE")).toEqual(["b"]);
      expect(idsFor("5")).toEqual(["b", "c"]);
    });
  });

  describe("fuzzyHit", () => {
    it.each([
      {
        title: "stays off for needles shorter than three characters",
        name: "Claude Opus 5.5",
        needle: "op",
        hit: false,
      },
      { title: "tolerates a single-character typo", name: "Claude Sonnet 5.5", needle: "sonet", hit: true },
      { title: "rejects a needle too far from every token", name: "Claude Sonnet 5.5", needle: "quartz", hit: false },
    ])("$title", ({ name, needle, hit }) => {
      expect(fuzzyHit(preparedName(name), needle)).toBe(hit);
    });

    it("matches through CJK bigrams of a long name", () => {
      const prepared = preparedName("阿里巴巴通义千问");
      expect(prepared.tokens[0]).toContain("义千");
      expect(fuzzyHit(prepared, "义千文")).toBe(true);
    });
  });
});

describe("search-rank", () => {
  describe("collect", () => {
    it.each(COLLECT_CASES)("%s", (_title, ids, needle, hits) => {
      const collected = collect(sourceOf(ids.map((id) => rankRow(id))), needle);
      expect(collected.map((h) => [h.result.id, h.match])).toEqual(hits);
    });

    it("caps the source and keeps the strongest matches", () => {
      const collected = collect(
        sourceOf([rankRow("glm-5.3"), rankRow("glm-5.3-flash"), rankRow("xglm-5.3")]),
        "glm-5.3",
        2,
      );
      expect(collected.map((h) => [h.result.id, h.match])).toEqual([
        ["glm-5.3", 4],
        ["glm-5.3-flash", 3],
      ]);
    });
  });

  describe("rankSearchHits", () => {
    it("breaks ties by source priority and score, deduping and capping without touching the input", () => {
      expect(
        rankSearchHits([hit("beta", "openSourceRankings", 4), hit("alpha", "modelRankings", 4)]).map((r) => r.name),
      ).toEqual(["alpha", "beta"]);
      expect(
        rankSearchHits([hit("low", "modelRankings", 4, 5), hit("high", "modelRankings", 4, 10)]).map((r) => r.name),
      ).toEqual(["high", "low"]);

      const deduped = rankSearchHits([
        hit("GPT-6.1 Sol", "modelRankings", 4),
        hit("gpt-6.1 sol", "openSourceRankings", 4),
      ]);
      expect(deduped).toHaveLength(1);
      expect(deduped[0]!.source).toBe("modelRankings");

      const hits = Array.from({ length: 25 }, (_, i) => hit(`model-${i}`, "modelRankings", 4));
      expect(rankSearchHits(hits)).toHaveLength(20);
      expect(hits[0]!.result.name).toBe("model-0");
    });
  });

  describe("detailLink", () => {
    it("maps a source onto the splat route the router matches", () => {
      expect(detailLink("hallucinationRankings", "a b")).toBe("/model/hall/a%20b");
      expect(PATHS.modelDetail).toBe("/model/*");

      const matched = matchRoutes(ROUTE_SHAPE, detailLink("openSourceRankings", "org/model"));
      const leaf = matched?.[matched.length - 1];
      expect(leaf?.route.path).toBe(PATHS.modelDetail);
      expect(leaf?.params["*"]).toBe("os/org/model");
    });
  });
});
