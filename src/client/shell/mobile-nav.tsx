import { MoreHorizontal, Settings } from "@/client/components/ui/icons";
import { Link } from "react-router";
import { useTranslation } from "@/client/i18n";
import { usePrefetch } from "@/client/hooks/use-prefetch";
import { FOCUS_RING } from "@/client/components/ui/interactive-classes";
import { useNavItems } from "./use-nav-items";

const BAR_BUTTON = `flex-1 flex flex-col items-center justify-center gap-1 text-center ui-label font-medium ui-motion ui-press ${FOCUS_RING} focus-visible:ring-inset min-h-16 py-2`;

function barItemClass(active: boolean): string {
  return `${BAR_BUTTON} relative ${active ? "text-text-primary" : "text-text-secondary"}`;
}

function iconWrapClass(active: boolean): string {
  return `inline-flex h-7 items-center justify-center rounded-lg px-3 ui-motion ${active ? "bg-bg-card shadow-xs ring-1 ring-border" : ""}`;
}

interface MobileNavProps {
  onMoreOpen: () => void;
  onSettingsOpen: () => void;
}

export default function MobileNav({ onMoreOpen, onSettingsOpen }: MobileNavProps) {
  const { t } = useTranslation();
  const { primary, more, isActive } = useNavItems();
  const { touch } = usePrefetch();

  const isMoreActive = more.some(isActive);

  return (
    <nav
      className="flex shrink-0 items-stretch border-t border-border bg-bg-secondary pb-[env(safe-area-inset-bottom,0px)] md:hidden"
      aria-label={t("navPrimaryMobile")}
    >
      {primary.map((item) => {
        const active = isActive(item);
        const Icon = item.icon;
        return (
          <Link
            key={item.path}
            to={item.path}
            aria-label={item.label}
            aria-current={active ? "page" : undefined}
            className={barItemClass(active)}
            onTouchStart={() => touch(item.path)}
          >
            <span className={iconWrapClass(active)}>
              <Icon size={18} aria-hidden="true" />
            </span>
            <span>{item.label}</span>
          </Link>
        );
      })}
      <button type="button" aria-label={t("more")} className={barItemClass(isMoreActive)} onClick={onMoreOpen}>
        <span className={iconWrapClass(isMoreActive)}>
          <MoreHorizontal size={18} aria-hidden="true" />
        </span>
        <span>{t("more")}</span>
      </button>
      <button type="button" aria-label={t("settings")} className={barItemClass(false)} onClick={onSettingsOpen}>
        <span className={iconWrapClass(false)}>
          <Settings size={18} aria-hidden="true" />
        </span>
        <span>{t("settings")}</span>
      </button>
    </nav>
  );
}
