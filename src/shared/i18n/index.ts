import type { en } from "./en.ts";

export type Lang = "en" | "zh";
export type TranslationKey = keyof typeof en;
export type Dictionary = Record<TranslationKey, string>;
type TranslationParams = Record<string, string | number>;
export type TFunction = (key: TranslationKey, params?: TranslationParams) => string;

export const DOC_META: Record<Lang, { html: string; og: string; ogAlternate: string }> = {
  zh: { html: "zh-CN", og: "zh_CN", ogAlternate: "en_US" },
  en: { html: "en", og: "en_US", ogAlternate: "zh_CN" },
};

function interpolate(template: string, params?: TranslationParams): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = params[key];
    return value === undefined || value === null ? match : String(value);
  });
}

export function createT(
  lang: Lang,
  dict: Dictionary,
  opts?: {
    onMissingParam?: (key: TranslationKey, rendered: string) => void;
    onMissingKey?: (key: string, lang: Lang) => void;
  },
): TFunction {
  return (key, params) => {
    const template: string | undefined = dict[key];
    if (template === undefined && opts?.onMissingKey) opts.onMissingKey(key, lang);
    const out = interpolate(template ?? key, params);
    if (opts?.onMissingParam && /\{\w+\}/.test(out)) opts.onMissingParam(key, out);
    return out;
  };
}
