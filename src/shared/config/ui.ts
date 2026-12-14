export const THEME_COLORS = { light: "#f9f9f9", dark: "#131313" } as const;

// Light-mode chart colours; the dark ramp lives in src/styles/theme.css (.dark --chart-*).
export const CHART_PALETTE = [
  "#0060de",
  "#16a34a",
  "#a16207",
  "#dc2626",
  "#9333ea",
  "#007e8a",
  "#ea580c",
  "#db2777",
] as const;

export const DONUT_PALETTE = ["#0060de", "#16a34a", "#a16207", "#dc2626", "#9333ea", "#007e8a"] as const;

type SupportedLocale = "zh-CN" | "en-US";

export function localeOf(lang: string): SupportedLocale {
  return lang === "zh" ? "zh-CN" : "en-US";
}

export const FALLBACK_DASH = "—";
export const FALLBACK_NA = "N/A";

export const MODALITY_KEYS = ["text", "image", "speech", "video"] as const;

export type ModalityKey = (typeof MODALITY_KEYS)[number];

export const MOBILE_MAX_WIDTH_PX = 767;

export const HOME_CHART_ROWS = 14;
export const HOME_CODING_AGENT_ROWS = 5;
export const HOME_OPEN_SOURCE_ROWS = 5;
export const HOME_PROVIDER_ROWS = 5;
export const HOME_HALLUCINATION_ROWS = 5;
export const HOME_USAGE_ROWS = 5;
export const HOME_DECISION_ROWS = 5;
export const HOME_CURSORBENCH_ROWS = 5;
