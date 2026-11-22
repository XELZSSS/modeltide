import { useState } from "react";

type Getter<T> = T | (() => T);

function valueOf<T>(v: Getter<T>): T {
  return typeof v === "function" ? (v as () => T)() : v;
}

export function useListKeyboard(
  itemCount: Getter<number>,
  onSelect: (index: number) => void,
  onClose?: () => void,
): {
  activeIndex: number;
  setActiveIndex: (value: number) => void;
  handleKeyDown: (e: KeyboardEvent) => void;
} {
  const [index, setIndex] = useState(-1);
  const count = valueOf(itemCount);
  const activeIndex = index < 0 ? -1 : Math.min(index, count - 1);

  function setActiveIndex(value: number): void {
    setIndex(value);
  }

  function handleKeyDown(e: KeyboardEvent): void {
    if (e.key === "Escape") {
      setIndex(-1);
      onClose?.();
      return;
    }
    if (count === 0) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") e.preventDefault();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIndex((activeIndex + 1) % count);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIndex(activeIndex <= 0 ? count - 1 : activeIndex - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (activeIndex >= 0) onSelect(activeIndex);
      setIndex(-1);
    }
  }

  return { activeIndex, setActiveIndex, handleKeyDown };
}
