import type { Logger } from "@/server/api/logger";
import { failureCode, shortTarget, type AttemptOutcome, type AttemptTiming } from "./failures";

export function logAttempt<T>(
  log: Logger | undefined,
  url: string,
  attempt: {
    attempt: number;
    retries: number;
    startedAt: number;
    timing: AttemptTiming;
    outcome: AttemptOutcome<T>;
  },
): void {
  if (!log) return;
  const { timing, outcome } = attempt;
  const parts = [
    `status=${timing.status ?? "-"}`,
    `ttfb=${timing.ttfbMs == null ? "-" : `${timing.ttfbMs}ms`}`,
    `total=${Date.now() - attempt.startedAt}ms`,
    `attempt=${attempt.attempt + 1}/${attempt.retries + 1}`,
  ];
  if (timing.bytes != null) parts.push(`bytes=${timing.bytes}`);
  if (outcome.kind === "fail") parts.push(`cause=${outcome.timedOut ? "timeout" : failureCode(outcome.cause)}`);
  if (outcome.kind === "throw") parts.push(`cause=${failureCode(outcome.error)}`);
  if (outcome.kind === "abort") parts.push("cause=aborted");
  log("info", `[upstream] ${shortTarget(url)} ${parts.join(" ")}`);
}
