import { describe, expect, it, vi } from "vitest";
import type { AppContext } from "./api/context";
import { ClientAbortError } from "./api/errors";
import { fanOut } from "./fan-out";
import { runLegs } from "./join-legs";
import { failingLeg, okLeg } from "@/test/fixtures";

describe("join-legs", () => {
  describe("runLegs", () => {
    it("keeps values aligned with their legs and reports failures by label", async () => {
      const { values, failures } = await runLegs([okLeg("a", 1), failingLeg("b", new Error("boom")), okLeg("c", 3)]);
      expect(values).toEqual([1, undefined, 3]);
      expect(failures.map((failure) => failure.label)).toEqual(["b"]);
    });

    it("rethrows the caller's abort when every leg was aborted", async () => {
      const abort = new ClientAbortError("gone");
      await expect(runLegs([failingLeg("a", abort), failingLeg("b", abort)])).rejects.toBe(abort);
    });

    it("wraps a total failure in a retryable error when a message is supplied", async () => {
      await expect(
        runLegs([failingLeg("a", new Error("x"))], { allFailedMessage: "all feeds failed" }),
      ).rejects.toMatchObject({ name: "UpstreamError", message: "all feeds failed", retryable: true });
    });

    it("never exceeds the requested concurrency", async () => {
      let active = 0;
      let peak = 0;
      const slow = (label: string) => ({
        label,
        run: async () => {
          active += 1;
          peak = Math.max(peak, active);
          await new Promise((resolve) => setTimeout(resolve, 5));
          active -= 1;
          return label;
        },
      });
      const { values } = await runLegs([slow("a"), slow("b"), slow("c"), slow("d")], { concurrency: 2 });
      expect(values).toEqual(["a", "b", "c", "d"]);
      expect(peak).toBe(2);
    });
  });
});

describe("fan-out", () => {
  const fanStub = () => {
    const log = vi.fn();
    return { ctx: { log } as unknown as AppContext, log };
  };
  const fanOpts = { tag: "demo" };

  describe("fanOut", () => {
    it("keeps the surviving legs and reports the failed one", async () => {
      const { ctx } = fanStub();
      const { values, failures } = await fanOut(ctx, [okLeg("a", 1), failingLeg("b", new Error("boom"))], fanOpts);
      expect(values).toEqual([1, undefined]);
      expect(failures.map((failure) => failure.label)).toEqual(["b"]);

      const clean = await fanOut(ctx, [okLeg("a", 1), okLeg("b", 2)], fanOpts);
      expect(clean.values).toEqual([1, 2]);
      expect(clean.failures).toEqual([]);
    });

    it("rethrows a caller hang-up even when the other legs succeeded", async () => {
      const { ctx } = fanStub();
      const abort = new ClientAbortError("gone");
      await expect(fanOut(ctx, [okLeg("a", 1), failingLeg("b", abort)], fanOpts)).rejects.toBe(abort);
    });
  });
});
