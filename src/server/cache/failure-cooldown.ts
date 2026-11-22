import { ClientAbortError, UpstreamError, isTimeoutLike } from "@/server/api/errors";
import { pruneBounded } from "@/server/util/throttle";

const FAILURE_COOLDOWN_MS = 45_000;
const FAILURE_COOLDOWN_MAX_KEYS = 512;

interface CooldownEntry {
  at: number;
  timeout: boolean;
  statusCode?: number;
  retryAfterMs?: number;
  windowMs?: number;
}

class FailureCooldown {
  private lastFail = new Map<string, CooldownEntry>();
  private staleFailures = new Map<string, number>();

  private liveEntry(key: string): CooldownEntry | undefined {
    const entry = this.lastFail.get(key);
    if (entry == null) return undefined;
    if (Date.now() - entry.at >= (entry.windowMs ?? FAILURE_COOLDOWN_MS)) {
      this.lastFail.delete(key);
      return undefined;
    }
    return entry;
  }

  private liveStaleFailure(key: string): boolean {
    const at = this.staleFailures.get(key);
    if (at == null) return false;
    if (Date.now() - at >= FAILURE_COOLDOWN_MS) {
      this.staleFailures.delete(key);
      return false;
    }
    return true;
  }

  isFailing(key: string): boolean {
    return this.liveStaleFailure(key) || this.liveEntry(key) !== undefined;
  }

  noteRefreshFailure(key: string, err: unknown): void {
    if (err instanceof ClientAbortError) return;
    this.staleFailures.delete(key);
    this.staleFailures.set(key, Date.now());
    pruneBounded(this.staleFailures, FAILURE_COOLDOWN_MAX_KEYS, (at) => Date.now() - at >= FAILURE_COOLDOWN_MS);
  }

  noteRefreshSuccess(key: string): void {
    this.staleFailures.delete(key);
  }

  throwIfCooling(key: string): void {
    const entry = this.liveEntry(key);
    if (entry == null) return;
    throw new UpstreamError(`Upstream refresh skipped (failure cooldown) for ${key}`, {
      ...(entry.timeout ? { timeout: true } : {}),
      ...(entry.statusCode != null ? { status: entry.statusCode } : {}),
      ...(entry.retryAfterMs != null ? { retryAfterMs: entry.retryAfterMs } : {}),
    });
  }

  record(key: string, err?: unknown): void {
    const now = Date.now();
    const upstream = err instanceof UpstreamError ? err : undefined;
    const entry: CooldownEntry = { at: now, timeout: isTimeoutLike(err) };
    if (upstream?.statusCode != null) entry.statusCode = upstream.statusCode;
    if (upstream?.retryAfterMs != null) {
      entry.retryAfterMs = upstream.retryAfterMs;
      entry.windowMs = upstream.retryAfterMs;
    }
    this.lastFail.delete(key);
    this.lastFail.set(key, entry);
    pruneBounded(this.lastFail, FAILURE_COOLDOWN_MAX_KEYS, (t) => now - t.at >= (t.windowMs ?? FAILURE_COOLDOWN_MS));
  }

  clear(): void {
    this.lastFail.clear();
    this.staleFailures.clear();
  }
}

export const refreshFailureCooldown = new FailureCooldown();

export function shouldCoolDown(err: unknown): boolean {
  if (err instanceof ClientAbortError) return false;
  if (err instanceof UpstreamError) return !err.watchdog;
  return isTimeoutLike(err);
}
