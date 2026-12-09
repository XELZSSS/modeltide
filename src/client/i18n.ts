import { useEffect, useMemo, useState } from "react";
import { createT, type Dictionary, type Lang, type TFunction } from "@/shared/i18n";
import { useSettingsStore } from "./stores/settings-store";
import { reportClientWarning } from "./monitoring";

const dictionaries = new Map<Lang, Dictionary>();
const dictionaryLoads = new Map<Lang, Promise<Dictionary>>();
const translators = new Map<Lang, TFunction>();

export function loadDictionary(lang: Lang): Promise<Dictionary> {
  const cached = dictionaries.get(lang);
  if (cached) return Promise.resolve(cached);
  const pending = dictionaryLoads.get(lang);
  if (pending) return pending;
  const load: Promise<Dictionary> =
    lang === "en" ? import("@/shared/i18n/en").then((mod) => mod.en) : import("@/shared/i18n/zh").then((mod) => mod.zh);
  const tracked = load.then((dict) => {
    dictionaries.set(lang, dict);
    dictionaryLoads.delete(lang);
    return dict;
  });
  dictionaryLoads.set(lang, tracked);
  return tracked;
}

function devTranslatorOpts() {
  return import.meta.env.DEV
    ? {
        onMissingParam: (key: string, out: string) =>
          reportClientWarning("i18n", `missing param for key "${key}": "${out}"`),
        onMissingKey: (key: string, l: Lang) =>
          reportClientWarning("i18n", `missing key "${key}" for lang "${l}", no translation`),
      }
    : undefined;
}

function tFor(lang: Lang, dict: Dictionary | undefined): TFunction {
  if (!dict) return createT(lang, {} as Dictionary, devTranslatorOpts());
  const cached = translators.get(lang);
  if (cached) return cached;
  const translator = createT(lang, dict, devTranslatorOpts());
  translators.set(lang, translator);
  return translator;
}

interface Translation {
  lang: Lang;
  t: TFunction;
  setLang: (lang: Lang) => void;
}

export function useTranslation(): Translation {
  const lang = useSettingsStore((state) => state.lang);
  const setLang = useSettingsStore((state) => state.setLang);
  const [readyLang, setReadyLang] = useState<Lang | null>(() => (dictionaries.has(lang) ? lang : null));
  const [prevLang, setPrevLang] = useState(lang);

  if (lang !== prevLang) {
    setPrevLang(lang);
    if (dictionaries.has(lang)) setReadyLang(lang);
  }

  useEffect(() => {
    if (dictionaries.has(lang)) return;
    let alive = true;
    void loadDictionary(lang)
      .then(() => {
        if (alive) setReadyLang(lang);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [lang]);

  const activeLang = dictionaries.has(lang) ? lang : (readyLang ?? lang);
  const activeDict = dictionaries.get(activeLang);
  const t = useMemo(() => tFor(activeLang, activeDict), [activeLang, activeDict]);
  return { lang, t, setLang };
}
