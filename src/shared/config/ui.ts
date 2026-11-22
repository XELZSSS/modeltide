export const THEME_COLORS = { light: "#ffffff", dark: "#09090b" } as const;

export const CHART_PALETTE = [
  "#f54900",
  "#009689",
  "#104e64",
  "#b45309",
  "#0e7490",
  "#e12ca7",
  "#ff2056",
  "#059669",
  "#1447e6",
  "#71717b",
] as const;

export const DONUT_PALETTE = ["#f54900", "#009689", "#104e64", "#b45309", "#e12ca7", "#71717b"] as const;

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
