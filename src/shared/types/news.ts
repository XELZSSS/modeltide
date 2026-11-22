export const NEWS_CATEGORIES = ["industry", "opensource", "hardware", "research"] as const;

export type NewsCategory = (typeof NEWS_CATEGORIES)[number];
export interface NewsItem {
  title: string;
  link: string;
  pubDate: string;
  source: string;
}
