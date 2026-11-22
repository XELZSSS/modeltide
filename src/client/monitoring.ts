import { CACHE_VERSION } from "@/shared/config/cache-version.gen.ts";

export function reportClientError(scope: string, err: unknown, detail?: Record<string, unknown>): void {
  const message = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
  console.error(`[client] ${scope} ${message}`, {
    build: CACHE_VERSION,
    path: window.location.pathname,
    online: navigator.onLine !== false,
    ...detail,
  });
  if (err instanceof Error && err.stack) console.error(err.stack);
}

export function installClientErrorReporting(): void {
  window.addEventListener("error", (event) => {
    reportClientError("window.error", event.error ?? event.message);
  });
  window.addEventListener("unhandledrejection", (event) => {
    reportClientError("unhandledrejection", event.reason);
  });
}
