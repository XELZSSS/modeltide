import { useEffect, useRef, type RefObject } from "react";

export function useClickOutside(target: RefObject<HTMLElement | null>, onOutside: () => void): void {
  const handler = useRef(onOutside);

  useEffect(() => {
    handler.current = onOutside;
  });

  useEffect(() => {
    function handle(e: Event): void {
      if (target.current && !target.current.contains(e.target as Node)) handler.current();
    }

    document.addEventListener("pointerdown", handle);
    document.addEventListener("focusin", handle);

    return () => {
      document.removeEventListener("pointerdown", handle);
      document.removeEventListener("focusin", handle);
    };
  }, [target]);
}
