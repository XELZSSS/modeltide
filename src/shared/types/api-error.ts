import type { ApiDomain } from "../config/api";

const API_ERROR_KINDS = [
  "client-abort",
  "timeout",
  "rate-limited",
  "upstream-unavailable",
  "validation",
  "not-found",
  "method-not-allowed",
  "internal",
] as const;

export type ApiErrorKind = (typeof API_ERROR_KINDS)[number];

export interface ApiErrorBody {
  error: {
    code: number;
    kind: ApiErrorKind;
    message: string;
    source?: ApiDomain;
    upstreamStatus?: number;
  };
}

const KIND_BY_STATUS = {
  400: "validation",
  404: "not-found",
  405: "method-not-allowed",
  408: "timeout",
  429: "rate-limited",
  499: "client-abort",
  502: "upstream-unavailable",
  503: "rate-limited",
  504: "timeout",
} as const satisfies Record<number, ApiErrorKind>;

export function defaultApiErrorKind(status: number): ApiErrorKind {
  return (KIND_BY_STATUS as Record<number, ApiErrorKind>)[status] ?? "internal";
}
