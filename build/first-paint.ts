import type { Plugin } from "vite";
import { SETTINGS_STORAGE_VERSION, STORAGE_KEYS } from "../src/shared/config/storage.ts";
import { DOC_META } from "../src/shared/i18n/index.ts";
import { THEME_MODES } from "../src/shared/types/app.ts";

const BOOT_TOKEN = "%MT_BOOT%";
const DOC_LANG_TOKEN = "%MT_DOC_LANG%";
const DOC_LOCALE_TOKEN = "%MT_DOC_LOCALE%";
const DOC_LOCALE_ALTERNATE_TOKEN = "%MT_DOC_LOCALE_ALTERNATE%";

function bootValues() {
  return {
    storageKey: STORAGE_KEYS.settings,
    storageVersion: SETTINGS_STORAGE_VERSION,
    themeModes: THEME_MODES,
    languages: Object.keys(DOC_META),
    docLang: Object.fromEntries(Object.entries(DOC_META).map(([lang, meta]) => [lang, meta.html])),
  };
}

const STATIC_DOC = DOC_META.en;

function fill(html: string, token: string, value: string): string {
  if (!html.includes(token)) {
    throw new Error(`index.html: no ${token} placeholder to fill in`);
  }
  return html.replaceAll(token, value);
}

export function firstPaint(): Plugin {
  return {
    name: "modeltide:first-paint",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        const withBoot = fill(html, BOOT_TOKEN, JSON.stringify(bootValues()));
        const withLang = fill(withBoot, DOC_LANG_TOKEN, STATIC_DOC.html);
        const withLocale = fill(withLang, DOC_LOCALE_TOKEN, STATIC_DOC.og);
        return fill(withLocale, DOC_LOCALE_ALTERNATE_TOKEN, STATIC_DOC.ogAlternate);
      },
    },
  };
}
