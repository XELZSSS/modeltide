export const THEME_COLORS = { light: "#ffffff", dark: "#161616" } as const;

export const CHART_PALETTE = [
  "#3b5cf6",
  "#2eaf5a",
  "#8e7231",
  "#d92e3c",
  "#623be2",
  "#0096b8",
  "#ee7330",
  "#e4429e",
] as const;

export const DONUT_PALETTE = ["#3b5cf6", "#2eaf5a", "#8e7231", "#d92e3c", "#623be2", "#0096b8"] as const;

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
