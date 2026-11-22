export interface CacheResult<T> {
  value: T;
  degraded: boolean;
  body?: string;
  producedAt: number;
}

export interface CacheScope {
  staleCapMs?: (value: unknown) => number | undefined;
  serveBody?: boolean;
}
