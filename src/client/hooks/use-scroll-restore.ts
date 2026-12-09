import { useCallback, useEffect, useRef, type RefObject } from "react";
import { historyIndex, isPopstateNavigation } from "@/client/router/navigation";

const SCROLL_RESTORE_WINDOW_MS = 5_000;

export function useScrollRestoreMain(mainRef: RefObject<HTMLElement | null>): {
  recordScroll: () => void;
  restoreScroll: () => void;
} {
  const scrollOffsets = useRef(new Map<number, number>());
  const stopRestore = useRef<(() => void) | null>(null);

  const recordScroll = useCallback((): void => {
    const main = mainRef.current;
    if (!main) return;
    scrollOffsets.current.set(historyIndex(), main.scrollTop);
  }, [mainRef]);

  const restoreScroll = useCallback((): void => {
    const main = mainRef.current;
    if (!main) return;
    stopRestore.current?.();
    stopRestore.current = null;
    const idx = historyIndex();
    if (!isPopstateNavigation()) {
      for (const key of scrollOffsets.current.keys()) if (key >= idx) scrollOffsets.current.delete(key);
      main.scrollTo({ top: 0 });
      return;
    }
    const target = scrollOffsets.current.get(idx) ?? 0;
    if (target === 0 || main.scrollHeight - main.clientHeight >= target) {
      main.scrollTo({ top: target });
      return;
    }
    const initial = main.scrollTop;
    let cancelled = false;
    const stop = (): void => {
      cancelled = true;
      clearTimeout(deadline);
      observer.disconnect();
      main.removeEventListener("scroll", onUserScroll);
    };
    const apply = (): void => {
      if (cancelled || main.scrollHeight - main.clientHeight < target) return;
      stop();
      main.scrollTo({ top: target });
    };
    const onUserScroll = (): void => {
      if (main.scrollTop !== initial) stop();
    };
    const observer = new MutationObserver(apply);
    const deadline = setTimeout(stop, SCROLL_RESTORE_WINDOW_MS);
    observer.observe(main, { childList: true, subtree: true });
    main.addEventListener("scroll", onUserScroll, { passive: true });
    stopRestore.current = stop;
  }, [mainRef]);

  useEffect(
    () => () => {
      stopRestore.current?.();
    },
    [],
  );

  return { recordScroll, restoreScroll };
}
