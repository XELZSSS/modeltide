import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { assertPayloadShape, normalizeHomeDashboard, unwrapListPartial } from "./decode/payload";
import { partialPollInterval } from "./query/partial-poll";

const list = (...ids: string[]) => ids.map((id) => ({ id }));

const DOMAIN = "domain";
const INDEX_LABEL = "artificialIndex";

const EMPTY_LISTS = {
  codingAgents: [],
  opensource: [],
  openSourceTasks: [],
  intelligence: [],
  coding: [],
  usage: [],
  decision: [],
  providers: [],
  hallucinations: [],
};

const MALFORMED_LIST = { data: [], partial: false, malformed: true };

type Case = [title: string, run: () => void];
const REFETCH_MS = 600_000;

const PARTIAL = { partial: true, data: [] };
const COMPLETE = { partial: false, data: [] };
const SETTLED_COUNTS = [0, 1, 2, 3, 4];

const isPartial = (data: unknown): boolean => (data as { partial?: unknown } | null)?.partial === true;

function poll(key: string, data: unknown, dataUpdateCount = 0, errorUpdateCount = 0): number | false {
  return partialPollInterval(
    { queryKey: ["poll-test", key], state: { data, dataUpdateCount, errorUpdateCount } },
    isPartial,
    REFETCH_MS,
  );
}

describe("payload", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("unwrapListPartial", () => {
    it.each([
      [
        "treats a payload that has not arrived yet as pending, not broken",
        undefined,
        { data: [], partial: false, malformed: false },
      ],
      ["reports a null payload as malformed so callers show an error, not an empty list", null, MALFORMED_LIST],
      ["reports a non-array data field as malformed", { data: { rows: [] } }, MALFORMED_LIST],
    ])("%s", (_title, payload, expected) => {
      expect(unwrapListPartial(payload, DOMAIN)).toEqual(expected);
    });

    it("decodes a well-formed payload and keeps the partial flag", () => {
      const payload = { data: list("a", "b"), partial: true };
      expect(unwrapListPartial<{ id: string }>(payload, DOMAIN)).toEqual({
        data: [{ id: "a" }, { id: "b" }],
        partial: true,
        malformed: false,
      });
    });
  });

  describe("normalizeHomeDashboard", () => {
    const payloadOf = (data: unknown, partial = false) => ({
      data,
      partial,
    });

    it("passes through every well-formed list and carries the partial flag", () => {
      const normalized = normalizeHomeDashboard(
        payloadOf(
          {
            codingAgents: [{ slug: "x" }],
            opensource: [{ id: "m", downloads: 1 }],
            openSourceTasks: [{ key: "text-generation", total: 1 }],
            intelligence: [{ id: "c" }],
            coding: [{ id: "b" }],
            usage: [{ id: "u", totalTokens: 1 }],
            decision: [{ id: "d", index: 1 }],
            providers: [{ name: "p" }],
            hallucinations: [{ name: "h" }],
          },
          true,
        ),
      );
      expect(normalized.malformed).toBe(false);
      expect(normalized.partial).toBe(true);
      expect(normalized.codingAgents).toHaveLength(1);
      expect(normalized.opensource).toHaveLength(1);
      expect(normalized.openSourceTasks).toHaveLength(1);
      expect(normalized.intelligence).toHaveLength(1);
      expect(normalized.coding).toHaveLength(1);
      expect(normalized.usage).toHaveLength(1);
      expect(normalized.decision).toHaveLength(1);
      expect(normalized.providers).toHaveLength(1);
      expect(normalized.hallucinations).toHaveLength(1);
    });

    it("reports a malformed payload while keeping the lists that are present", () => {
      expect(normalizeHomeDashboard(null)).toEqual({
        ...EMPTY_LISTS,
        partial: false,
        malformed: true,
      });

      const missing = normalizeHomeDashboard(payloadOf({ codingAgents: [{ slug: "x" }] }));
      expect(missing.malformed).toBe(true);
      expect(missing.codingAgents).toHaveLength(1);
      expect(missing.opensource).toEqual([]);

      const wrongType = normalizeHomeDashboard(payloadOf({ codingAgents: "nope", opensource: [] }));
      expect(wrongType.malformed).toBe(true);
      expect(wrongType.codingAgents).toEqual([]);
    });
  });

  describe("assertPayloadShape", () => {
    it.each<Case>([
      [
        "throws a labelled error for a malformed payload",
        () => expect(() => assertPayloadShape(true, INDEX_LABEL)).toThrow("artificialIndex: malformed payload"),
      ],
      ["stays quiet for a healthy payload", () => expect(() => assertPayloadShape(false, INDEX_LABEL)).not.toThrow()],
    ])("%s", (_, run) => run());
  });
});

describe("partial-poll", () => {
  describe("partialPollInterval", () => {
    it("never polls a complete or missing payload", () => {
      expect(poll("complete", COMPLETE, 3)).toBe(false);
      expect(poll("missing", undefined)).toBe(false);
    });

    it("keeps polling a partial payload until the budget runs out, then opens a fresh window", () => {
      const key = "budget";
      for (const settled of SETTLED_COUNTS) expect(poll(key, PARTIAL, settled)).toBe(REFETCH_MS);
      expect(poll(key, PARTIAL, 5)).toBe(false);
      expect(poll(key, PARTIAL, 6)).toBe(REFETCH_MS);
      expect(poll(key, PARTIAL, 3)).toBe(REFETCH_MS);
      expect(poll(key, PARTIAL, 8)).toBe(false);

      expect(poll("errors", PARTIAL, 0, 0)).toBe(REFETCH_MS);
      expect(poll("errors", PARTIAL, 2, 3)).toBe(false);

      expect(poll("cleared", PARTIAL, 4)).toBe(REFETCH_MS);
      expect(poll("cleared", COMPLETE, 5)).toBe(false);
      expect(poll("cleared", PARTIAL, 9)).toBe(REFETCH_MS);
    });
  });
});
