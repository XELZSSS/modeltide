import { useLocation, type DataRouter } from "react-router";
import type { RouteHandle } from "./route-meta";
import { reportClientWarning } from "@/client/monitoring";

let router: DataRouter | null = null;

let popstateNavigation = false;
let traversing = false;

export function attachRouter(next: DataRouter): void {
  router = next;
  window.addEventListener("popstate", () => {
    traversing = true;
    popstateNavigation = true;
  });
  next.subscribe(() => {
    if (traversing) {
      traversing = false;
      return;
    }
    popstateNavigation = false;
  });
}

export function usePathname(): string {
  return useLocation().pathname;
}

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
    reportClientWarning("router", `ignoring malformed navigation target: ${to}`);
    return;
  }
  if (url.origin !== window.location.origin) {
    window.location.assign(url.href);
    return;
  }
  const active = router;
  if (active === null) return;
  popstateNavigation = false;
  const target = `${url.pathname}${url.search}${url.hash}`;
  void active.navigate(target, { replace, state: { from: window.location.pathname } }).catch((err: unknown) => {
    reportClientWarning("router", err);
  });
}

export function routePrefetchTarget(path: string): { queries?: readonly unknown[]; load?: () => Promise<unknown> } {
  const matches = router?.match(path) ?? [];
  const handle = matches[matches.length - 1]?.route.handle as RouteHandle | undefined;
  return { queries: handle?.prefetch, load: handle?.load };
}
