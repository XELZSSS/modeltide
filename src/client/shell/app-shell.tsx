import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router";
import { useSettingsStore } from "@/client/stores";
import { useTranslation } from "@/client/i18n";
import { useDevice } from "@/client/device";
import DesktopNav from "./desktop-nav";
import MobileNav from "./mobile-nav";
import ErrorBoundary from "@/client/components/feedback/error-boundary";
import { loadMobileMoreSheet, loadSettingsSheet } from "./sheet-loaders";
import ContractSkewNotice from "@/client/components/feedback/contract-skew-notice";
import { PAGE_GUTTER, PAGE_WIDTH } from "@/client/nav/layout";
import { THEME_COLORS } from "@/shared/config";
import { useScrollRestoreMain } from "@/client/hooks/use-scroll-restore";

const SettingsSheet = lazy(loadSettingsSheet);
const MobileMoreSheet = lazy(loadMobileMoreSheet);

const SYSTEM_DARK_QUERY = "(prefers-color-scheme: dark)";

type SheetKind = "settings" | "more";

interface OpenSheet {
  kind: SheetKind;
  routeKey: string;
}

export default function AppShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const isMobile = useDevice();
  const themeMode = useSettingsStore((state) => state.themeMode);

  const [opened, setOpened] = useState<OpenSheet | null>(null);
  const [mounted, setMounted] = useState<Record<SheetKind, boolean>>({ settings: false, more: false });
  const [systemDark, setSystemDark] = useState(() => window.matchMedia(SYSTEM_DARK_QUERY).matches);

  const mainRef = useRef<HTMLElement | null>(null);
  const { recordScroll, restoreScroll } = useScrollRestoreMain(mainRef);

  const { pathname, search } = useLocation();
  const routeKey = `${pathname}${search}`;
  const openSheet = opened !== null && opened.routeKey === routeKey ? opened.kind : null;

  useEffect(() => {
    const query = window.matchMedia(SYSTEM_DARK_QUERY);
    const onSystemTheme = (event: MediaQueryListEvent): void => {
      setSystemDark(event.matches);
    };
    query.addEventListener("change", onSystemTheme);
    return () => query.removeEventListener("change", onSystemTheme);
  }, []);

  const isDark = themeMode === "system" ? systemDark : themeMode === "dark";

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
    document.documentElement.style.colorScheme = isDark ? "dark" : "light";
    for (const meta of document.querySelectorAll("meta[name='theme-color']")) {
      meta.setAttribute("content", isDark ? THEME_COLORS.dark : THEME_COLORS.light);
    }
  }, [isDark]);

  useEffect(() => {
    const main = mainRef.current;
    if (main === null) return;
    main.addEventListener("scroll", recordScroll, { passive: true });
    return () => main.removeEventListener("scroll", recordScroll);
  }, [recordScroll]);

  useEffect(() => {
    restoreScroll();
  }, [routeKey, restoreScroll]);

  const closeSheet = (): void => {
    setOpened(null);
  };

  const open = (kind: SheetKind): void => {
    setMounted((current) => (current[kind] ? current : { ...current, [kind]: true }));
    setOpened({ kind, routeKey });
  };

  return (
    <div className="flex h-[100dvh] flex-col overflow-x-hidden bg-bg-primary pt-[env(safe-area-inset-top,0px)]">
      <a
        href="#main-content"
        className="sr-only ui-label focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-md focus:border focus:border-border focus:bg-bg-primary focus:px-4 focus:py-2 focus:ring-2 focus:ring-ring focus:outline-none"
      >
        {t("skipToContent")}
      </a>
      <DesktopNav />
      <main
        ref={mainRef}
        id="main-content"
        tabIndex={-1}
        aria-label={t("mainContent")}
        className="min-h-0 flex-1 overflow-x-hidden overflow-y-scroll overscroll-contain focus:outline-none"
      >
        <div className={`${PAGE_WIDTH} ${PAGE_GUTTER}`}>
          <ContractSkewNotice />
        </div>
        {children}
      </main>
      <MobileNav onMoreOpen={() => open("more")} onSettingsOpen={() => open("settings")} />
      {isMobile && mounted.settings && (
        <ErrorBoundary>
          <Suspense fallback={null}>
            <SettingsSheet open={openSheet === "settings"} onClose={closeSheet} />
          </Suspense>
        </ErrorBoundary>
      )}
      {isMobile && mounted.more && (
        <ErrorBoundary>
          <Suspense fallback={null}>
            <MobileMoreSheet open={openSheet === "more"} onClose={closeSheet} />
          </Suspense>
        </ErrorBoundary>
      )}
    </div>
  );
}
