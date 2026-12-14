import type { AppContext } from "../api/context";
import { rethrowIfClientAbort } from "../api/errors";
import { errMsg } from "@/shared/utils";
import { runLegs, type Leg, type LegFailure, type LegValues } from "./join-legs";

interface FanOutOptions {
  tag: string;
  allFailedMessage?: string;
  concurrency?: number;
}

interface FanOutResult<L extends readonly Leg<unknown>[]> {
  values: LegValues<L>;
  failures: LegFailure[];
}

export async function fanOut<L extends readonly Leg<unknown>[]>(
  ctx: AppContext,
  legs: readonly [...L],
  opts: FanOutOptions,
): Promise<FanOutResult<L>> {
  return runLegs(legs, {
    allFailedMessage: opts.allFailedMessage,
    concurrency: opts.concurrency,
    onFailure: (failure) => {
      rethrowIfClientAbort(failure.reason);
      ctx.log("warn", `[${opts.tag}] ${failure.label} leg failed: ${errMsg(failure.reason)}`);
    },
  });
}
