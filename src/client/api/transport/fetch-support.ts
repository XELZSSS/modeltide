import type { ApiDomain } from "@/shared/config/api";
import type { ApiErrorBody, ApiErrorKind } from "@/shared/types/api-error";
import { defaultApiErrorKind } from "@/shared/types/api-error";
import { reportClientWarning } from "@/client/monitoring";

const CLIENT_FETCH_TIMEOUT_MS = 35_000;
const MAX_RESPONSE_TEXT_SHOWN = 500;

interface MergedSignal {
  signal: AbortSignal;
  dispose: () => void;
}

const NO_DISPOSE = (): void => {};

export function withTimeout(signal: AbortSignal | undefined, ms: number = CLIENT_FETCH_TIMEOUT_MS): MergedSignal {
  const timeout = AbortSignal.timeout(ms);
  if (!signal) return { signal: timeout, dispose: NO_DISPOSE };
  if (signal.aborted) return { signal, dispose: NO_DISPOSE };
  if (timeout.aborted) return { signal: timeout, dispose: NO_DISPOSE };
  const ctrl = new AbortController();
  const onSignalAbort = (): void => {
    ctrl.abort(signal.reason);
  };
  const onTimeoutAbort = (): void => {
    ctrl.abort(timeout.reason);
  };
  signal.addEventListener("abort", onSignalAbort, { once: true });
  timeout.addEventListener("abort", onTimeoutAbort, { once: true });
  return {
    signal: ctrl.signal,
    dispose: () => {
      signal.removeEventListener("abort", onSignalAbort);
      timeout.removeEventListener("abort", onTimeoutAbort);
    },
  };
}

interface ParsedError {
  message: string;
  kind: ApiErrorKind;
  source?: ApiDomain;
  upstreamStatus?: number;
}

export async function parseErrorResponse(res: Response): Promise<ParsedError> {
  const kind = defaultApiErrorKind(res.status);
  const ct = res.headers.get("content-type") ?? "";
  try {
    if (ct.includes("application/json")) {
      const body = (await res.json()) as ApiErrorBody | null;
      const error = body?.error;
      if (error !== undefined) {
        return {
          message: error.message,
          kind: error.kind ?? kind,
          source: error.source,
          upstreamStatus: error.upstreamStatus,
        };
      }
    } else {
      const text = await res.text();
      if (text) return { message: text.slice(0, MAX_RESPONSE_TEXT_SHOWN), kind };
    }
  } catch (e) {
    reportClientWarning("api.fetch", e);
  }
  return { message: `HTTP ${res.status}: ${res.statusText}`, kind };
}

export function retryAfterSeconds(header: string | null): number | undefined {
  const seconds = Number(header);
  return header !== null && Number.isFinite(seconds) && seconds > 0 ? seconds : undefined;
}
