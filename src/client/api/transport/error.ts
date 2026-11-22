import type { ApiDomain } from "@/shared/config/api";
import type { ApiErrorKind } from "@/shared/types/api-error";

export type ClientErrorKind = ApiErrorKind | "malformed" | "network" | "offline" | "unknown";

interface ClientErrorDetail {
  status?: number;
  source?: ApiDomain;
  upstreamStatus?: number;
  retryAfterS?: number;
}

export class ApiClientError extends Error {
  readonly kind: ClientErrorKind;
  readonly status?: number;
  readonly source?: ApiDomain;
  readonly upstreamStatus?: number;
  readonly retryAfterS?: number;

  constructor(message: string, kind: ClientErrorKind, detail: ClientErrorDetail = {}) {
    super(message);
    this.name = "ApiClientError";
    this.kind = kind;
    if (detail.status !== undefined) this.status = detail.status;
    if (detail.source !== undefined) this.source = detail.source;
    if (detail.upstreamStatus !== undefined) this.upstreamStatus = detail.upstreamStatus;
    if (detail.retryAfterS !== undefined) this.retryAfterS = detail.retryAfterS;
  }
}

export function malformedPayload(message: string): ApiClientError {
  return new ApiClientError(message, "malformed");
}

export function isAbortError(err: unknown): boolean {
  const name = (err as { name?: unknown } | null | undefined)?.name;
  return name === "AbortError" || name === "TimeoutError";
}
