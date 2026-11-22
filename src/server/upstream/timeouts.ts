const UPSTREAM_TIMEOUT_MS = 12_000;

export const BACKOFF_MAX_MS = 2_000;

export const UPSTREAM_FETCH_OPTS = { timeoutMs: UPSTREAM_TIMEOUT_MS, retries: 1 } as const;

const FEED_TIMEOUT_MS = 10_000;
export const FEED_FETCH_OPTS = { timeoutMs: FEED_TIMEOUT_MS, retries: 1 } as const;

export const NETWORK_RETRY_BACKOFF_MS = 1_500;

const FETCH_OPTS = [UPSTREAM_FETCH_OPTS, FEED_FETCH_OPTS] as const;

const WORST_CASE_UPSTREAM_CALL_MS = Math.max(...FETCH_OPTS.map((o) => o.timeoutMs * (o.retries + 1))) + BACKOFF_MAX_MS;

export const UPSTREAM_MAX_CONNECTIONS = 6;

export const RETRY_AFTER_MAX_MS = 5 * 60_000;

export const SHARED_REFRESH_TIMEOUT_MS = WORST_CASE_UPSTREAM_CALL_MS;

export const PLATFORM_WAIT_UNTIL_CAP_MS = 30_000;

export const INFLIGHT_HANG_GUARD_MARGIN_MS = 2_000;

export const INFLIGHT_HANG_GUARD_MS = SHARED_REFRESH_TIMEOUT_MS + INFLIGHT_HANG_GUARD_MARGIN_MS;
