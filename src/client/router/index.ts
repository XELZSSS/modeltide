import { createBrowserRouter } from "react-router";
import { ROUTES } from "./routes";
import type { RouteHandle } from "./route-meta";

export const router = createBrowserRouter(ROUTES);

let popstateNavigation = false;
let traversing = false;

window.addEventListener("popstate", () => {
  traversing = true;
  popstateNavigation = true;
});

router.subscribe(() => {
  if (traversing) {
    traversing = false;
    return;
  }
  popstateNavigation = false;
});

export function isPopstateNavigation(): boolean {
  return popstateNavigation;
}

interface HistoryState {
  idx?: unknown;
  usr?: unknown;
}

function historyState(): HistoryState | null {
  return (window.history.state as HistoryState | null) ?? null;
}

export function historyIndex(): number {
  const raw = historyState()?.idx;
  return typeof raw === "number" && Number.isInteger(raw) && raw >= 0 ? raw : 0;
}

export function historyFrom(): string | null {
  const usr = historyState()?.usr as { from?: unknown } | undefined;
  return typeof usr?.from === "string" ? usr.from : null;
}

export function canGoBack(): boolean {
  return historyIndex() > 0;
}

export function navigate(to: string, replace = false): void {
  let url: URL;
  try {
    url = new URL(to, window.location.href);
  } catch {
    console.warn(`[router] ignoring malformed navigation target: ${to}`);
    return;
  }
  if (url.origin !== window.location.origin) {
    window.location.assign(url.href);
    return;
  }
  popstateNavigation = false;
  const target = `${url.pathname}${url.search}${url.hash}`;
  void router.navigate(target, { replace, state: { from: window.location.pathname } }).catch((err: unknown) => {
    console.warn("[router] navigation failed:", err);
  });
}

export function routePrefetchTarget(path: string): { queries?: readonly unknown[]; load?: () => Promise<unknown> } {
  const matches = router.match(path) ?? [];
  const handle = matches[matches.length - 1]?.route.handle as RouteHandle | undefined;
  return { queries: handle?.prefetch, load: handle?.load };
}

export { usePathname } from "./use-pathname";
