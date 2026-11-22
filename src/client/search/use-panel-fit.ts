import { computed, onBeforeUnmount, onMounted, ref, watch, type ComputedRef, type CSSProperties, type Ref } from "vue";

const PANEL_MAX_PX = 448;
const PANEL_MIN_PX = 176;
const PANEL_GAP_PX = 6;
const PANEL_EDGE_PX = 8;

interface PanelFitOptions {
  isOpen: () => boolean;
  canSearch: () => boolean;
  inputRef: Ref<HTMLInputElement | null>;
}

export function usePanelFit(opts: PanelFitOptions): { panelStyle: ComputedRef<CSSProperties | undefined> } {
  const panelHeight = ref<number | null>(null);
  let fitFrame = 0;

  const panelStyle = computed<CSSProperties | undefined>(() =>
    panelHeight.value === null ? undefined : { maxHeight: `${panelHeight.value}px` },
  );

  function fitPanel(): void {
    const input = opts.inputRef.value;
    if (!input) return;
    const clipBottom = Math.min(
      input.closest("main")?.getBoundingClientRect().bottom ?? window.innerHeight,
      window.innerHeight,
    );
    const room = clipBottom - input.getBoundingClientRect().bottom - PANEL_GAP_PX - PANEL_EDGE_PX;
    panelHeight.value = Math.max(PANEL_MIN_PX, Math.min(PANEL_MAX_PX, Math.round(room)));
  }

  function scheduleFit(): void {
    if (!opts.isOpen() || !opts.canSearch() || fitFrame !== 0) return;
    fitFrame = requestAnimationFrame(() => {
      fitFrame = 0;
      fitPanel();
    });
  }

  watch(
    [opts.isOpen, opts.canSearch],
    ([open, searchable]) => {
      if (open && searchable) scheduleFit();
    },
    { flush: "post" },
  );

  onMounted(() => {
    window.addEventListener("resize", scheduleFit, { passive: true });
    window.addEventListener("scroll", scheduleFit, { passive: true, capture: true });
  });

  onBeforeUnmount(() => {
    window.removeEventListener("resize", scheduleFit);
    window.removeEventListener("scroll", scheduleFit, { capture: true });
    if (fitFrame !== 0) cancelAnimationFrame(fitFrame);
  });

  return { panelStyle };
}
