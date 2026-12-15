import { describe, expect, it } from "vitest";
import type { OpenSourceModelEntry } from "@/shared/types";
import { keepOpenSourceRanking, mapListModel, mapModel } from "./parse";
import { LicenseDropTally } from "./license-tally";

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
