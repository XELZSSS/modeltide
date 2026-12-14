import { rethrowIfAllAborted, UpstreamError } from "../api/errors";
import { UPSTREAM_MAX_CONNECTIONS } from "../upstream/timeouts";

const DEFAULT_LEG_CONCURRENCY = UPSTREAM_MAX_CONNECTIONS;

export interface Leg<T> {
  label: string;
  run: () => Promise<T>;
}

export interface LegFailure {
  label: string;
  reason: unknown;
}

interface RunLegsOptions {
  concurrency?: number;
  onFailure?: (failure: LegFailure) => void;
  allFailedMessage?: string;
}

type LegValue<L> = L extends Leg<infer T> ? T : never;

export type LegValues<L extends readonly Leg<unknown>[]> = { [K in keyof L]: LegValue<L[K]> | undefined };

export async function runLegs<L extends readonly Leg<unknown>[]>(
  legs: readonly [...L],
  opts: RunLegsOptions = {},
): Promise<{ values: LegValues<L>; failures: LegFailure[] }> {
  const tasks = legs.map((leg) => leg.run);
  const settled = await runCapped(tasks, opts.concurrency ?? Math.min(tasks.length, DEFAULT_LEG_CONCURRENCY));

  const failures: LegFailure[] = [];
  settled.forEach((result, i) => {
    if (result.status !== "rejected") return;
    const failure: LegFailure = { label: legs[i]!.label, reason: result.reason };
    failures.push(failure);
    opts.onFailure?.(failure);
  });
  rethrowIfAllAborted(settled);

  if (opts.allFailedMessage != null && failures.length === legs.length) {
    throw new UpstreamError(opts.allFailedMessage, { retryable: true });
  }

  const values = settled.map((result) => (result.status === "fulfilled" ? result.value : undefined));
  return { values: values as unknown as LegValues<L>, failures };
}

async function runCapped<T>(
  tasks: readonly (() => Promise<T>)[],
  concurrency: number,
): Promise<PromiseSettledResult<T>[]> {
  const results: PromiseSettledResult<T>[] = [];
  const total = tasks.length;
  let cursor = 0;
  const runner = async (): Promise<void> => {
    while (cursor < total) {
      const i = cursor;
      cursor += 1;
      try {
        results[i] = { status: "fulfilled", value: await tasks[i]!() };
      } catch (reason) {
        results[i] = { status: "rejected", reason };
      }
    }
  };
  const runnerCount = Math.max(1, Math.min(concurrency, total));
  const runners: Promise<void>[] = [];
  for (let i = 0; i < runnerCount; i++) runners.push(runner());
  await Promise.all(runners);
  return results;
}
