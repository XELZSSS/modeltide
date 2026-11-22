import { useEffect, useId, useRef } from "react";
import { useClickOutside } from "@/client/hooks/use-click-outside";
import { useDebouncedTerm } from "./use-debounced-term";
import { useListKeyboard } from "./use-list-keyboard";

type Getter<T> = T | (() => T);

function valueOf<T>(v: Getter<T>): T {
  return typeof v === "function" ? (v as () => T)() : v;
}

interface ComboboxOptions {
  initialValue: string;
  externalValue?: Getter<string>;
  minQuery: number;
  itemCount: Getter<number>;
  isOpen: boolean;
  isFocused: boolean;
  setOpen: (open: boolean) => void;
  setFocused: (focused: boolean) => void;
  onSelect: (index: number) => void;
}

export function useCombobox({
  initialValue,
  externalValue,
  minQuery,
  itemCount,
  isOpen,
  isFocused,
  setOpen,
  setFocused,
  onSelect,
}: ComboboxOptions) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const inputId = useId();
  const listboxId = useId();
  const statusId = useId();
  const { inputValue, debounced, composing, setInputValue, setComposing, setDebouncedDirect } = useDebouncedTerm(
    initialValue,
    200,
  );
  const external = externalValue === undefined ? undefined : valueOf(externalValue);
  const seenExternal = useRef(external);
  useEffect(() => {
    if (external === undefined || seenExternal.current === external) return;
    seenExternal.current = external;
    if (external !== debounced && external !== inputValue) setDebouncedDirect(external);
  }, [external, debounced, inputValue, setDebouncedDirect]);
  const canSearch = !composing && inputValue.trim().length >= minQuery;

  const select = (index: number): void => {
    if (index < 0 || index >= valueOf(itemCount)) return;
    setOpen(false);
    onSelect(index);
  };

  const { activeIndex, setActiveIndex, handleKeyDown } = useListKeyboard(itemCount, select, () => {
    setOpen(false);
    inputRef.current?.focus();
  });

  useClickOutside(containerRef, () => {
    setOpen(false);
  });

  useEffect(() => {
    if (!isOpen || activeIndex < 0) return;
    listRef.current
      ?.querySelector(`#${CSS.escape(`${listboxId}-option-${activeIndex}`)}`)
      ?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, isOpen, listboxId]);

  function onKeyDown(e: KeyboardEvent): void {
    if (e.isComposing || composing) return;
    if (!isOpen && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      if (canSearch) setOpen(true);
      return;
    }
    if (!isOpen) return;
    handleKeyDown(e);
  }

  function onChange(value: string): void {
    setInputValue(value);
    setActiveIndex(-1);
  }

  function onCompositionEnd(): void {
    setComposing(false);
    const value = inputRef.current?.value ?? "";
    if (value.trim().length >= minQuery) {
      setOpen(true);
      setActiveIndex(-1);
    }
  }

  function onFocus(): void {
    setFocused(true);
    if (canSearch) {
      setOpen(true);
      setActiveIndex(-1);
    }
  }

  function onClear(): void {
    setDebouncedDirect("");
    setOpen(false);
    setActiveIndex(-1);
    setComposing(false);
    inputRef.current?.focus();
  }

  return {
    containerRef,
    inputRef,
    listRef,
    inputId,
    listboxId,
    statusId,
    inputValue,
    debounced,
    canSearch,
    isOpen,
    isFocused,
    activeIndex,
    onChange,
    onFocus,
    onBlur: () => {
      setFocused(false);
    },
    onKeyDown,
    onCompositionStart: () => {
      setComposing(true);
    },
    onCompositionEnd,
    onHover: setActiveIndex,
    onSelectIndex: select,
    onClear,
  };
}

export type ComboboxController = ReturnType<typeof useCombobox>;
