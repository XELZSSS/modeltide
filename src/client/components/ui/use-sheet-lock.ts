import { useEffect, useRef } from "react";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const PANEL_SELECTOR = "[data-sheet-panel]";

interface LockEntry {
  inerted: HTMLElement[];
}

const lockStack: LockEntry[] = [];
let bodyOwner: LockEntry | null = null;
let prevOverflow = "";
let prevPaddingRight = "";

function appRootChildren(): HTMLElement[] {
  const root = document.getElementById("root");
  if (!root) return [];
  return Array.from(root.children).filter((el): el is HTMLElement => el instanceof HTMLElement);
}

function applyLock(entry: LockEntry): void {
  bodyOwner = entry;
  prevOverflow = document.body.style.overflow;
  prevPaddingRight = document.body.style.paddingRight;
  const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
  document.body.style.overflow = "hidden";
  if (scrollbarWidth > 0) document.body.style.paddingRight = `${scrollbarWidth}px`;
  entry.inerted = appRootChildren().filter((el) => !el.hasAttribute("inert"));
  for (const el of entry.inerted) el.setAttribute("inert", "");
}

function releaseLock(entry: LockEntry): void {
  if (bodyOwner !== entry) return;
  document.body.style.overflow = prevOverflow;
  document.body.style.paddingRight = prevPaddingRight;
  bodyOwner = null;
}

function releaseInert(entry: LockEntry): void {
  for (const el of entry.inerted) el.removeAttribute("inert");
  entry.inerted = [];
}

function syncLock(): void {
  const owner = lockStack[0];
  if (bodyOwner === owner) return;
  if (bodyOwner) {
    releaseInert(bodyOwner);
    releaseLock(bodyOwner);
  }
  if (owner) applyLock(owner);
}

function topPanel(): HTMLElement | null {
  const panels = document.querySelectorAll<HTMLElement>(PANEL_SELECTOR);
  return panels[panels.length - 1] ?? null;
}

export function useSheetLock(open: boolean, onClose?: () => void): void {
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    const node = open ? topPanel() : null;
    if (!node) return;

    const active = document.activeElement;
    const trigger = active instanceof HTMLElement && active !== document.body && !node.contains(active) ? active : null;
    (node.querySelector<HTMLElement>(FOCUSABLE_SELECTOR) ?? node).focus();

    const entry: LockEntry = { inerted: [] };
    lockStack.push(entry);
    syncLock();

    const onKeydown = (event: KeyboardEvent): void => {
      if (event.key === "Escape" && !event.isComposing) closeRef.current?.();
      if (event.key !== "Tab") return;
      const focusable = node.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      const firstEl = focusable[0];
      const lastEl = focusable[focusable.length - 1];
      if (!firstEl || !lastEl) return;
      if (event.shiftKey && document.activeElement === firstEl) {
        event.preventDefault();
        lastEl.focus();
      } else if (!event.shiftKey && document.activeElement === lastEl) {
        event.preventDefault();
        firstEl.focus();
      }
    };

    document.addEventListener("keydown", onKeydown);

    return () => {
      document.removeEventListener("keydown", onKeydown);
      const index = lockStack.indexOf(entry);
      if (index >= 0) lockStack.splice(index, 1);
      releaseInert(entry);
      syncLock();
      trigger?.focus();
    };
  }, [open]);
}
