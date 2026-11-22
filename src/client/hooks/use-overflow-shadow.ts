import { useCallback, useEffect, useSyncExternalStore, type RefObject } from "react";

const EDGE_EPSILON_PX = 1;

function hasMoreBelow(node: HTMLElement | null): boolean {
  if (node === null) return false;
  return node.scrollTop + node.clientHeight < node.scrollHeight - EDGE_EPSILON_PX;
}

export function useOverflowShadow(el: RefObject<HTMLElement | null>): {
  moreBelow: boolean;
  measure: () => void;
} {
  const subscribe = useCallback(
    (onChange: () => void): (() => void) => {
      window.addEventListener("resize", onChange);
      const node = el.current;
      node?.addEventListener("scroll", onChange, { passive: true });
      return () => {
        window.removeEventListener("resize", onChange);
        node?.removeEventListener("scroll", onChange);
      };
    },
    [el],
  );

  const moreBelow = useSyncExternalStore(
    subscribe,
    () => hasMoreBelow(el.current),
    () => false,
  );

  useEffect(() => {
    window.dispatchEvent(new Event("resize"));
  }, [el]);

  const measure = useCallback((): void => {
    window.dispatchEvent(new Event("resize"));
  }, []);

  return { moreBelow, measure };
}
