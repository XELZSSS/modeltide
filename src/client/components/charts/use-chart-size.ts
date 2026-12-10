import { useEffect, useRef, useState } from "react";

export interface ChartSize {
  width: number;
  height: number;
}

/**
 * Pixel size of a chart container, tracked with ResizeObserver so the SVG
 * charts render at the same size Chart.js canvases did. Starts at 0x0; the
 * first observer callback fires right after mount with the real size.
 */
export function useChartSize<T extends HTMLElement>(): {
  ref: React.RefObject<T | null>;
  size: ChartSize;
} {
  const ref = useRef<T | null>(null);
  const [size, setSize] = useState<ChartSize>({ width: 0, height: 0 });

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const update = (): void => {
      setSize((previous) =>
        previous.width === element.clientWidth && previous.height === element.clientHeight
          ? previous
          : { width: element.clientWidth, height: element.clientHeight },
      );
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return { ref, size };
}
