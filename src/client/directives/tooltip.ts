import type { Directive, DirectiveBinding } from "vue";

interface TooltipState {
  tip: HTMLElement;
  cleanup: () => void;
}

const states = new WeakMap<HTMLElement, TooltipState>();

const bindings = new WeakMap<HTMLElement, DirectiveBinding>();

function textOf(el: HTMLElement, binding: DirectiveBinding): string {
  const v = binding.value;
  if (v != null && String(v).trim() !== "") return String(v).trim();
  return (el.textContent ?? "").trim();
}

function hide(el: HTMLElement): void {
  const state = states.get(el);
  if (!state) return;
  state.tip.remove();
  state.cleanup();
  states.delete(el);
}

function show(el: HTMLElement, text: string): void {
  if (!text) return;
  hide(el);

  const tip = document.createElement("div");
  tip.className =
    "ui-surface pointer-events-none fixed z-[9999] max-w-[min(20rem,calc(100vw-16px))] rounded-lg bg-popover px-2.5 py-1.5 ui-label text-text-primary break-words";
  tip.setAttribute("role", "tooltip");
  tip.textContent = text;
  tip.style.visibility = "hidden";
  document.body.appendChild(tip);

  const rect = el.getBoundingClientRect();
  const tipRect = tip.getBoundingClientRect();
  let left = rect.left + rect.width / 2 - tipRect.width / 2;
  left = Math.max(8, Math.min(left, window.innerWidth - tipRect.width - 8));
  let top = rect.top - tipRect.height - 6;
  if (top < 8) top = Math.min(rect.bottom + 6, window.innerHeight - tipRect.height - 8);
  top = Math.max(8, top);

  tip.style.left = `${left}px`;
  tip.style.top = `${top}px`;
  tip.style.visibility = "visible";

  const onScroll = () => hide(el);
  window.addEventListener("scroll", onScroll, true);
  const cleanup = () => window.removeEventListener("scroll", onScroll, true);
  states.set(el, { tip, cleanup });
}

export const vTooltip: Directive<HTMLElement, string | null | undefined> = {
  mounted(el, binding) {
    bindings.set(el, binding);
    const enter = () => {
      const current = bindings.get(el);
      if (!current) return;
      const text = textOf(el, current);
      if (!text) return;
      if (el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1) return;
      show(el, text);
    };
    const leave = () => hide(el);
    el.addEventListener("mouseenter", enter);
    el.addEventListener("mouseleave", leave);
    el.addEventListener("focus", enter);
    el.addEventListener("blur", leave);
    (el as HTMLElement & { __tooltipHandlers?: { enter: () => void; leave: () => void } }).__tooltipHandlers = {
      enter,
      leave,
    };
  },
  updated(el, binding) {
    bindings.set(el, binding);
    const state = states.get(el);
    if (state && textOf(el, binding) !== state.tip.textContent) {
      hide(el);
    }
  },
  unmounted(el) {
    const handlers = (el as HTMLElement & { __tooltipHandlers?: { enter: () => void; leave: () => void } })
      .__tooltipHandlers;
    if (handlers) {
      el.removeEventListener("mouseenter", handlers.enter);
      el.removeEventListener("mouseleave", handlers.leave);
      el.removeEventListener("focus", handlers.enter);
      el.removeEventListener("blur", handlers.leave);
    }
    bindings.delete(el);
    hide(el);
  },
};
