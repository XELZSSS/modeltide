import { useCallback, useEffect, useState } from "react";

export function useDebouncedTerm(
  initial: string,
  delayMs: number,
): {
  inputValue: string;
  debounced: string;
  composing: boolean;
  setInputValue: (value: string) => void;
  setComposing: (value: boolean) => void;
  setDebouncedDirect: (value: string) => void;
} {
  const [inputValue, setInputValue] = useState(initial);
  const [debounced, setDebounced] = useState(initial);
  const [composing, setComposing] = useState(false);

  useEffect(() => {
    if (composing) return;
    const timer = setTimeout(() => setDebounced(inputValue), delayMs);
    return () => clearTimeout(timer);
  }, [inputValue, composing, delayMs]);

  const setDebouncedDirect = useCallback((value: string): void => {
    setDebounced(value);
    setInputValue(value);
  }, []);

  return { inputValue, debounced, composing, setInputValue, setComposing, setDebouncedDirect };
}
