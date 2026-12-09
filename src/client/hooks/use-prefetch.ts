import { useEffect, useRef } from "react";
import { routePrefetchTarget } from "@/client/router/navigation";
import { preloadChunk } from "@/client/router/lazy-view";
import { prefetchQueries, type PrefetchTarget } from "@/client/router/prefetch";

const HOVER_PREFETCH_DELAY_MS = 150;
const TOUCH_PREFETCH_DELAY_MS = 300;

interface PrefetchIntent<Id> {
  hover: (id: Id) => void;
  touch: (id: Id) => void;
  cancel: () => void;
}

export function usePrefetchIntent<Id>(target: (id: Id) => PrefetchTarget): PrefetchIntent<Id> {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const targetRef = useRef(target);

  useEffect(() => {
    targetRef.current = target;
  });

  const cancel = (): void => {
    if (timer.current === null) return;
    clearTimeout(timer.current);
    timer.current = null;
  };

  useEffect(() => cancel, []);

  return {
    hover: (id) => {
      cancel();
      timer.current = setTimeout(() => {
        timer.current = null;
        const { queries, load } = targetRef.current(id);
        prefetchQueries(queries ?? []);
        preloadChunk(load);
      }, HOVER_PREFETCH_DELAY_MS);
    },
    touch: (id) => {
      const { queries, load } = targetRef.current(id);
      preloadChunk(load);
      cancel();
      timer.current = setTimeout(() => {
        timer.current = null;
        prefetchQueries(queries ?? []);
      }, TOUCH_PREFETCH_DELAY_MS);
    },
    cancel,
  };
}

export function usePrefetch(): PrefetchIntent<string> {
  return usePrefetchIntent<string>((path) => routePrefetchTarget(path) as PrefetchTarget);
}
