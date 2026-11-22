export interface SourcePayload<T> {
  data: T;
  partial: boolean;
}

export function isPartialPayload(value: unknown): boolean {
  if (typeof value !== "object" || value === null) return false;
  const v = value as { partial?: unknown; data?: unknown };
  return v.partial === true && "data" in v;
}
