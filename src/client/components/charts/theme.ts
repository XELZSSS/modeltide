import { useSyncExternalStore } from "react";
import { CHART_PALETTE, DONUT_PALETTE } from "@/shared/config/ui";

export interface ChartTheme {
  grid: string;
  tickSecondary: string;
  tooltipBg: string;
  tooltipText: string;
  readonly palette: readonly string[];
  readonly donut: readonly string[];
}

function documentIsDark(): boolean {
  const root = document.documentElement;
  return root.classList.contains("dark") || root.style.colorScheme === "dark";
}

function fallbackTheme(): ChartTheme {
  const dark = documentIsDark();
  return {
    grid: dark ? "rgba(250, 250, 250, 0.10)" : "#e0e0e0",
    tickSecondary: dark ? "#a3a3a3" : "#525252",
    tooltipBg: dark ? "#212121" : "#ffffff",
    tooltipText: dark ? "#e6e6e6" : "#171717",
    palette: CHART_PALETTE,
    donut: DONUT_PALETTE,
  };
}

export const CHART_HEIGHT = "h-40 sm:h-45";

export const FLEX_CHART_HEIGHT = `flex-1 min-h-40 ${CHART_HEIGHT}`;

export const RADAR_CHART_HEIGHT = "h-80 sm:h-100";

export const RANKING_CHART_HEIGHT = "flex-1 min-h-55 sm:min-h-60";

export const CHART_EMPTY_CLASS = "flex items-center justify-center text-center ui-body-secondary";

function resolveChartTheme(): ChartTheme {
  const fallback = fallbackTheme();
  const styles = getComputedStyle(document.documentElement);
  const read = (name: string, fallbackValue: string) => styles.getPropertyValue(name).trim() || fallbackValue;
  return {
    grid: read("--border", fallback.grid),
    tickSecondary: read("--text-secondary", fallback.tickSecondary),
    tooltipBg: read("--bg-secondary", fallback.tooltipBg),
    tooltipText: read("--text-primary", fallback.tooltipText),
    palette: Array.from({ length: CHART_PALETTE.length }, (_, i) =>
      read(`--chart-${i + 1}`, fallback.palette[i] ?? "#888888"),
    ),
    donut: Array.from({ length: DONUT_PALETTE.length }, (_, i) =>
      read(`--donut-${i + 1}`, fallback.donut[i] ?? "#888888"),
    ),
  };
}

let sharedTheme: ChartTheme | null = null;
let sharedSignature = "";
let observing = false;
const listeners = new Set<() => void>();

function currentTheme(): ChartTheme {
  if (sharedTheme) return sharedTheme;
  sharedTheme = resolveChartTheme();
  sharedSignature = themeSignature(sharedTheme);
  return sharedTheme;
}

function themeSignature(theme: ChartTheme): string {
  return [theme.grid, theme.tickSecondary, theme.tooltipBg, theme.tooltipText, ...theme.palette, ...theme.donut].join(
    "\u0000",
  );
}

function subscribeTheme(listener: () => void): () => void {
  ensureObserver();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function ensureObserver(): void {
  if (observing) return;
  observing = true;
  let scheduled = false;
  const onMutate = (): void => {
    if (scheduled) return;
    scheduled = true;
    queueMicrotask(() => {
      scheduled = false;
      const next = resolveChartTheme();
      const signature = themeSignature(next);
      if (signature === sharedSignature) return;
      sharedSignature = signature;
      sharedTheme = next;
      for (const listener of listeners) listener();
    });
  };
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const observer = new MutationObserver(onMutate);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style"] });
  media.addEventListener("change", onMutate);
}

export function useChartTheme(): ChartTheme {
  return useSyncExternalStore(subscribeTheme, currentTheme, currentTheme);
}

export const AXIS_MAX = 100;
export const AXIS_STEP = 20;

export function ceilToStep(peak: number): number {
  return Math.ceil(peak / AXIS_STEP) * AXIS_STEP;
}

export function seriesColor(theme: ChartTheme, index: number): string {
  return theme.palette[index % theme.palette.length] || "#888888";
}
