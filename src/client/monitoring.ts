import { CACHE_VERSION } from "@/shared/config/cache-version.gen.ts";

function clientContext(detail?: Record<string, unknown>): Record<string, unknown> {
  return {
    build: CACHE_VERSION,
    path: typeof window !== "undefined" ? window.location.pathname : undefined,
    online: typeof navigator !== "undefined" ? navigator.onLine !== false : undefined,
    ...detail,
  };
}

function describeError(err: unknown): string {
  return err instanceof Error ? err.name + ": " + err.message : String(err);
}

export function reportClientError(scope: string, err: unknown, detail?: Record<string, unknown>): void {
  console.error("[client] " + scope + " " + describeError(err), clientContext(detail));
  if (err instanceof Error && err.stack) console.error(err.stack);
}

export function reportClientWarning(scope: string, err: unknown, detail?: Record<string, unknown>): void {
  console.warn("[client] " + scope + " " + describeError(err), clientContext(detail));
}

export function installClientErrorReporting(): void {
  window.addEventListener("error", (event) => {
    reportClientError("window.error", event.error ?? event.message);
  });
  window.addEventListener("unhandledrejection", (event) => {
    reportClientError("unhandledrejection", event.reason);
  });
}
