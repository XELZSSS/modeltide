import { useEffect, useRef, useState } from "react";
import type { ChartTheme } from "@/client/charts/theme";

export interface ChartTooltipLine {
  color: string;
  text: string;
}

interface ChartTooltipProps {
  theme: ChartTheme;
  title?: string;
  lines: readonly ChartTooltipLine[];
  x: number;
  y: number;
  containerWidth: number;
}

const TOOLTIP_FLIP_Y = 88;
const TOOLTIP_MAX_WIDTH = 240;
const TOOLTIP_EDGE_GUTTER = 4;

/**
 * HTML tooltip matching the Chart.js theme this replaces: theme-token
 * background/border, 10px radius and padding, a coloured marker per line,
 * and a fade via the ui-motion token (which the global reduced-motion
 * stylesheet collapses to a near-instant transition).
 */
export default function ChartTooltip({ theme, title, lines, x, y, containerWidth }: ChartTooltipProps) {
  const [shown, setShown] = useState(false);
  const tipRef = useRef<HTMLDivElement | null>(null);
  // Fall back to the widest the card can get (maxWidth) until the real width
  // is measured; a long model name makes the card far wider than a short one,
  // and clamping by a guessed half-width is what pushed edge tooltips
  // outside the chart frame (which clips with overflow-hidden).
  const [halfWidth, setHalfWidth] = useState(TOOLTIP_MAX_WIDTH / 2);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const element = tipRef.current;
    if (!element) return;
    const measure = (): void => {
      if (element.offsetWidth > 0) setHalfWidth(element.offsetWidth / 2);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const clampedLeft =
    containerWidth > halfWidth * 2 + TOOLTIP_EDGE_GUTTER * 2
      ? Math.min(Math.max(x, halfWidth + TOOLTIP_EDGE_GUTTER), containerWidth - halfWidth - TOOLTIP_EDGE_GUTTER)
      : containerWidth / 2;
  const below = y < TOOLTIP_FLIP_Y;

  return (
    <div
      ref={tipRef}
      className="pointer-events-none absolute z-10 ui-motion"
      style={{
        left: clampedLeft,
        top: y,
        transform: `translate(-50%, ${below ? "12px" : "calc(-100% - 12px)"})`,
        backgroundColor: theme.tooltipBg,
        color: theme.tooltipText,
        border: `1px solid ${theme.grid}`,
        borderRadius: 10,
        padding: 10,
        opacity: shown ? 1 : 0,
        // max-content keeps the card at its natural width (capped by maxWidth)
        // instead of shrink-to-fit squeezing it against the right edge, where
        // the space left of the clamped anchor is what an abspos box sees.
        width: "max-content",
        maxWidth: TOOLTIP_MAX_WIDTH,
      }}
    >
      {title ? (
        <div style={{ fontSize: 12, fontWeight: 600, marginBottom: lines.length > 0 ? 4 : 0 }}>{title}</div>
      ) : null}
      {lines.map((line, index) => (
        <div key={index} className="flex items-center" style={{ fontSize: 12 }}>
          <span
            className="shrink-0"
            style={{
              width: 10,
              height: 10,
              borderRadius: 3,
              marginRight: 6,
              backgroundColor: line.color,
            }}
          />
          <span>{line.text}</span>
        </div>
      ))}
    </div>
  );
}
