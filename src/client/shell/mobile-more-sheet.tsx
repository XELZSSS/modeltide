import { ChevronRight, Search } from "@/client/components/ui/icons";
import { Link } from "react-router";
import { useTranslation } from "@/client/i18n";
import { usePrefetch } from "@/client/hooks/use-prefetch";
import { rankingTabHref } from "@/client/nav/sources";
import Sheet from "@/client/components/ui/sheet";
import SheetBody from "@/client/components/ui/sheet-body";
import SheetHeader from "@/client/components/ui/sheet-header";
import { useNavItems } from "./use-nav-items";

const MODEL_SEARCH_HREF = rankingTabHref("modelRankings");

interface MobileMoreSheetProps {
  open: boolean;
  onClose: () => void;
}

export default function MobileMoreSheet({ open, onClose }: MobileMoreSheetProps) {
  const { t } = useTranslation();
  const { more, isActive } = useNavItems();
  const prefetch = usePrefetch();

  return (
    <Sheet open={open} label={t("navMore")} onClose={onClose}>
      <SheetBody>
        <SheetHeader title={t("more")} onClose={onClose} />

        <Link
          to={MODEL_SEARCH_HREF}
          className="mb-3 flex items-center gap-2 rounded-md border border-border px-3 py-2.5 text-text-secondary ui-motion hoverable:hover:bg-surface-hover hoverable:hover:text-text-primary"
          onClick={onClose}
        >
          <Search size={16} aria-hidden="true" />
          <span className="ui-body">{t("searchAction")}</span>
        </Link>

        <nav className="divide-y divide-border" aria-label={t("navSecondary")}>
          {more.map((item) => {
            const active = isActive(item);
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                aria-current={active ? "page" : undefined}
                className={`flex items-center justify-between gap-3 py-3 ui-motion focus-visible:bg-surface-hover focus-visible:outline-none ${
                  active ? "text-text-primary" : "text-text-secondary hoverable:hover:bg-surface-hover"
                }`}
                onClick={onClose}
                onTouchStart={() => prefetch.touch(item.path)}
                onMouseEnter={() => prefetch.hover(item.path)}
                onMouseLeave={prefetch.cancel}
                onFocus={() => prefetch.hover(item.path)}
                onBlur={prefetch.cancel}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span className={active ? "shrink-0 text-text-primary" : "shrink-0 text-text-secondary"}>
                    <Icon size={18} aria-hidden="true" />
                  </span>
                  <span className="ui-body">{item.label}</span>
                </span>
                <ChevronRight size={16} className="shrink-0 text-text-tertiary" aria-hidden="true" />
              </Link>
            );
          })}
        </nav>
      </SheetBody>
    </Sheet>
  );
}
