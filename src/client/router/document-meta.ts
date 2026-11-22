import { useEffect } from "react";
import { createStore } from "@/client/utils/store";
import { useLocation, useMatches } from "react-router";
import { DOC_META, type Lang, type TFunction, type TranslationKey } from "@/shared/i18n";
import { useTranslation } from "@/client/i18n";
import type { RouteHandle } from "./route-meta";

const ROBOTS_SELECTOR = 'meta[name="robots"]';

interface DocMetaState {
  softNotFound: boolean;
  detailTitle: string | null;
  setSoftNotFound: (value: boolean) => void;
  setDetailTitle: (value: string | null) => void;
}

const useDocMetaStore = createStore<DocMetaState>((set) => ({
  softNotFound: false,
  detailTitle: null,
  setSoftNotFound: (softNotFound) => set({ softNotFound }),
  setDetailTitle: (detailTitle) => set({ detailTitle }),
}));

export function useSoftNotFound(missing: boolean): void {
  useEffect(() => {
    useDocMetaStore.getState().setSoftNotFound(missing);
    return () => useDocMetaStore.getState().setSoftNotFound(false);
  }, [missing]);
}

export function useDocumentViewTitle(title: string | null): void {
  useEffect(() => {
    useDocMetaStore.getState().setDetailTitle(title);
    return () => useDocMetaStore.getState().setDetailTitle(null);
  }, [title]);
}

export function syncDocumentMeta(lang: Lang, t: TFunction): void {
  const locale = DOC_META[lang];
  document.documentElement.lang = locale.html;
  const description = t("metaDescription");
  for (const selector of [
    'meta[name="description"]',
    'meta[property="og:description"]',
    'meta[name="twitter:description"]',
  ]) {
    document.querySelector(selector)?.setAttribute("content", description);
  }
  document.querySelector('meta[property="og:locale"]')?.setAttribute("content", locale.og);
  document.querySelector('meta[property="og:locale:alternate"]')?.setAttribute("content", locale.ogAlternate);
}

export function useDocumentMeta(): void {
  const { pathname } = useLocation();
  const matches = useMatches();
  const { t, lang } = useTranslation();
  const softNotFound = useDocMetaStore((state) => state.softNotFound);
  const detailTitle = useDocMetaStore((state) => state.detailTitle);
  const handle = matches.at(-1)?.handle as RouteHandle | undefined;

  useEffect(() => {
    const known = handle?.titleKey !== undefined && handle.titleKey !== "notFound" && !softNotFound;
    const titleKey = (handle?.titleKey ?? "notFound") as TranslationKey;
    const title = known ? (detailTitle ?? t(titleKey)) : t("notFound");
    document.title = `${title} · ${t("appName")}`;
    const robots = document.querySelector(ROBOTS_SELECTOR);
    if (known) {
      robots?.remove();
      return;
    }
    if (robots) return;
    const noindex = document.createElement("meta");
    noindex.name = "robots";
    noindex.content = "noindex";
    document.head.appendChild(noindex);
  }, [pathname, handle, t, lang, softNotFound, detailTitle]);
}
