import { describe, expect, it } from "vitest";
import { isCostFieldInput } from "@/shared/scenario";
import { aaModel, t } from "@/test/fixtures";
import { providerStatsOf } from "./rankings/provider-stats";

const providerModel = (creator: string, speed: number | null) =>
  aaModel({
    model_creators: { name: creator, color: null, logo: null },
    speed:
      speed == null
        ? null
        : { median_output_speed: speed, time_to_first_token: null, time_to_first_answer_token: null },
  });
const providerModels = [
  providerModel("OpenAI", 100),
  providerModel("OpenAI", 200),
  providerModel("Anthropic", null),
  providerModel("Google", null),
  providerModel("DeepSeek", 50),
];

describe("cost-inputs", () => {
  describe("isCostFieldInput", () => {
    it("accepts an empty field while typing and an integer, a decimal or a trailing or leading point", () => {
      expect(isCostFieldInput("")).toBe(true);
      expect(isCostFieldInput("   ")).toBe(true);
      expect(isCostFieldInput("12.5")).toBe(true);
      expect(isCostFieldInput("12.")).toBe(true);
      expect(isCostFieldInput(".5")).toBe(true);
    });

    it("rejects a lone point, which Number() would turn into NaN and price as zero", () => {
      expect(isCostFieldInput(".")).toBe(false);
      expect(isCostFieldInput("1.2.3")).toBe(false);
      expect(isCostFieldInput("-1")).toBe(false);
    });
  });
});

describe("provider-stats", () => {
  describe("providerStatsOf", () => {
    it("keeps the default count ordering and gives every provider a distinct mid-tone colour", () => {
      const stats = providerStatsOf(providerModels, t);
      expect(stats).toHaveLength(4);
      expect(stats[0]!.name).toBe("OpenAI");
      expect(stats[0]!.count).toBe(2);

      const colors = stats.map((s) => s.color);
      expect(new Set(colors).size).toBe(colors.length);
      for (const color of colors) expect(color).toMatch(/^hsl\(/);
    });

    it("replaces near-black brand colours with readable, distinct hues", () => {
      const blackBrand = (creator: string) =>
        aaModel({ model_creators: { name: creator, color: "#000000", logo: null } });
      const stats = providerStatsOf([blackBrand("OpenAI"), blackBrand("Z.ai")], t);
      expect(stats.map((s) => s.color)).not.toContain("#000000");
      expect(new Set(stats.map((s) => s.color)).size).toBe(2);
    });
  });
});
