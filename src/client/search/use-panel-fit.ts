import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";

const PANEL_MAX_PX = 448;
const PANEL_MIN_PX = 176;
const PANEL_GAP_PX = 6;
const PANEL_EDGE_PX = 8;

interface PanelFitOptions {
  isOpen: () => boolean;
  canSearch: () => boolean;
  inputRef: RefObject<HTMLInputElement | null>;
}

export function usePanelFit(opts: PanelFitOptions): { panelStyle: CSSProperties | undefined } {
  const [panelHeight, setPanelHeight] = useState<number | null>(null);
  const optsRef = useRef(opts);
  const fitFrame = useRef(0);
  const open = opts.isOpen();
  const searchable = opts.canSearch();

  useEffect(() => {
    optsRef.current = opts;
  });

  const fitPanel = (): void => {
    const input = optsRef.current.inputRef.current;
    if (!input) return;
    const clipBottom = Math.min(
      input.closest("main")?.getBoundingClientRect().bottom ?? window.innerHeight,
      window.innerHeight,
    );
    const room = clipBottom - input.getBoundingClientRect().bottom - PANEL_GAP_PX - PANEL_EDGE_PX;
    setPanelHeight(Math.max(PANEL_MIN_PX, Math.min(PANEL_MAX_PX, Math.round(room))));
  };

  const scheduleFit = (): void => {
    const current = optsRef.current;
    if (!current.isOpen() || !current.canSearch() || fitFrame.current !== 0) return;
    fitFrame.current = requestAnimationFrame(() => {
      fitFrame.current = 0;
      fitPanel();
    });
  };

  useEffect(() => {
    if (open && searchable) scheduleFit();
  }, [open, searchable]);

  useEffect(() => {
    window.addEventListener("resize", scheduleFit, { passive: true });
    window.addEventListener("scroll", scheduleFit, { passive: true, capture: true });
    return () => {
      window.removeEventListener("resize", scheduleFit);
      window.removeEventListener("scroll", scheduleFit, { capture: true });
      if (fitFrame.current !== 0) cancelAnimationFrame(fitFrame.current);
    };
  }, []);

  return { panelStyle: panelHeight === null ? undefined : { maxHeight: `${panelHeight}px` } };
}
