import { useSearchParams } from "react-router";
import { navigate } from "@/client/router/navigation";
import { usePathname } from "@/client/router/navigation";

function resolveInitialTab<T extends string>(validTabs: readonly T[], raw: string | null, fallback: T): T {
  return raw != null && (validTabs as readonly string[]).includes(raw) ? (raw as T) : fallback;
}

export function useClientTab<T extends string>(
  paramKey: string,
  validTabs: readonly T[],
  fallback: T,
): [T, (tabId: string) => void] {
  const [searchParams] = useSearchParams();
  const pathname = usePathname();
  const activeTab = resolveInitialTab(validTabs, searchParams.get(paramKey), fallback);

  function setTab(tabId: string): void {
    if (!(validTabs as readonly string[]).includes(tabId)) return;
    const next = new URLSearchParams(searchParams);
    if (next.get(paramKey) === tabId) return;
    next.set(paramKey, tabId);
    navigate(`${pathname}?${next.toString()}`);
  }

  return [activeTab, setTab];
}
