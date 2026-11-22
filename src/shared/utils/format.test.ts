import { describe, expect, it } from "vitest";
import { t } from "@/test/fixtures";
import { formatDollar, formatPricePerMillion } from "./money";
import { formatShortNumber, formatTokens, formatTrend, ratioToPercent } from "./number";
import { dedupeBy, normalizeModelKey, titleCase } from "./text";
import { isHttpUrl, isInternalHref, safeHref } from "./url";

const JS_URL = "javascript:alert(1)";

describe("number", () => {
  describe("ratioToPercent", () => {
    it("scales a ratio onto a percentage and rejects anything outside 0..1", () => {
      expect(ratioToPercent(0.5)).toBe(50);
      expect(ratioToPercent(1)).toBe(100);
      expect(ratioToPercent(1.5)).toBeNull();
      expect(ratioToPercent(null)).toBeNull();
    });
  });

  describe("formatShortNumber", () => {
    it("rounds small values and promotes across the K/M/B/T ladder", () => {
      expect(formatShortNumber(2.345)).toBe("2.35");
      expect(formatShortNumber(1200)).toBe("1.20K");
      expect(formatShortNumber(999_996)).toBe("1.00M");
      expect(formatShortNumber(1_500_000_000)).toBe("1.50B");
      expect(formatShortNumber(2.5e12)).toBe("2.50T");
      expect(formatShortNumber(Number.NaN)).toBe("—");
    });
  });

  describe("formatTokens", () => {
    it("uses one decimal, dropping a trailing .0, and falls back through the translator", () => {
      expect(formatTokens(1500)).toBe("1.5K");
      expect(formatTokens(2000)).toBe("2K");
      expect(formatTokens(500)).toBe("500");
      expect(formatTokens(null, t)).toBe("notAvailable");
    });
  });

  describe("formatTrend", () => {
    it("signs the change, caps it at 99% and falls back for a missing value", () => {
      expect(formatTrend(2.5)).toBe("+2.5%");
      expect(formatTrend(-1)).toBe("-1.0%");
      expect(formatTrend(99.96)).toBe(">99%");
      expect(formatTrend(-99.96)).toBe("<-99%");
      expect(formatTrend(null, t)).toBe("notAvailable");
    });
  });
});

describe("money", () => {
  describe("formatDollar", () => {
    it("falls back for a missing or non-finite amount", () => {
      expect(formatDollar(null)).toBe("N/A");
      expect(formatDollar(Number.NaN)).toBe("N/A");
    });

    it("keeps the magnitude precision, the sign and the smallest printable bound", () => {
      expect(formatDollar(1234.567)).toBe("$1234.57");
      expect(formatDollar(0.004)).toBe("$0.004");
      expect(formatDollar(-2.5)).toBe("-$2.50");
      expect(formatDollar(0.00001)).toBe("<$0.0001");
      expect(formatDollar(-0.00001)).toBe(">-$0.0001");
    });
  });

  describe("formatPricePerMillion", () => {
    it("appends the per-million unit and falls back for a missing amount", () => {
      expect(formatPricePerMillion(2)).toBe("$2.00/M tokens");
      expect(formatPricePerMillion(null)).toBe("N/A");
    });
  });
});

describe("text", () => {
  describe("normalizeModelKey", () => {
    it("keys a price-tier, qualified or trailing variant by its base name", () => {
      expect(normalizeModelKey("openai/gpt-6-1-sol:free")).toBe("gpt61sol");
      expect(normalizeModelKey("vendor/model (high effort)")).toBe("model");
      expect(normalizeModelKey("vendor/model:thinking")).toBe("thinking");
    });
  });

  describe("dedupeBy", () => {
    it("keeps the first row per key, treats a blank key as unique and preserves order", () => {
      const rows = [
        { id: "a", n: 1 },
        { id: "b", n: 2 },
        { id: "a", n: 3 },
        { id: "", n: 4 },
        { id: "", n: 5 },
      ];
      expect(dedupeBy(rows, (row) => row.id).map((row) => row.n)).toEqual([1, 2, 4, 5]);
      expect(dedupeBy([{ k: null }, { k: null }], (item) => item.k)).toHaveLength(2);
    });
  });

  describe("titleCase", () => {
    it("splits and collapses separators while capitalising each word", () => {
      expect(titleCase("gpt-6-1-sol")).toBe("Gpt 6 1 Sol");
      expect(titleCase("a--b__c")).toBe("A B C");
    });
  });
});

describe("url", () => {
  describe("isHttpUrl", () => {
    it("accepts only the http and https protocols", () => {
      expect(isHttpUrl("https://example.com/a")).toBe(true);
      expect(isHttpUrl("  http://example.com  ")).toBe(true);
      expect(isHttpUrl("ftp://example.com")).toBe(false);
      expect(isHttpUrl(JS_URL)).toBe(false);
      expect(isHttpUrl("//example.com")).toBe(false);
    });
  });

  describe("safeHref", () => {
    it("passes a usable href through and rejects a protocol-relative or non-http target", () => {
      expect(safeHref("/models?tab=openRouterRankings")).toBe("/models?tab=openRouterRankings");
      expect(safeHref("https://example.com/a")).toBe("https://example.com/a");
      expect(safeHref("//evil.example")).toBeUndefined();
      expect(safeHref("/\\evil.example")).toBeUndefined();
      expect(safeHref(JS_URL)).toBeUndefined();
      expect(safeHref(undefined)).toBeUndefined();
    });

    it("strips control characters before deciding", () => {
      expect(safeHref("https://example.com/\u0000path")).toBe("https://example.com/path");
      expect(safeHref("\u0000")).toBeUndefined();
    });
  });

  describe("isInternalHref", () => {
    it("accepts only a path on the same origin", () => {
      const origin = "https://example.com";
      expect(isInternalHref("/models", origin)).toBe(true);
      expect(isInternalHref("#top", origin)).toBe(false);
      expect(isInternalHref("https://other.example/a", origin)).toBe(false);
    });
  });
});
