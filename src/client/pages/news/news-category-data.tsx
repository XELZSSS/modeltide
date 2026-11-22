import { useMemo } from "react";
import { Clock, ExternalLink, Search } from "@/client/components/ui/icons";
import { useTranslation } from "@/client/i18n";
import { useDevice } from "@/client/device";
import { useSuspenseNewsState } from "@/client/api/view-models";
import { useMalformedGuard } from "@/client/hooks/use-malformed-guard";
import EmptyState from "@/client/components/feedback/empty-state";
import PartialNotice from "@/client/components/feedback/partial-notice";
import Pagination from "@/client/components/navigation/pagination";
import { DEFAULT_PAGE_SIZE, MOBILE_PAGE_SIZE, usePagedData } from "@/client/components/table/paging";
import { formatDate, formatRelativeTime, safeHref } from "@/shared/utils";
import type { NewsCategory, NewsItem } from "@/shared/types";
import { ROW_PADDING } from "@/client/nav/layout";
import { FOCUS_RING } from "@/client/components/ui/interactive-classes";
import Button from "@/client/components/ui/button";
import { useRouteSearchTerm } from "@/client/hooks/use-route-search-term";

const ROW_CLASS = `group flex flex-col gap-1 md:flex-row md:items-start md:justify-between md:gap-4 ${ROW_PADDING} ui-motion ${FOCUS_RING} focus-visible:ring-inset hoverable:hover:bg-surface-hover`;

function getRowId(item: NewsItem): string {
  return item.link || `${item.source}::${item.title}::${item.pubDate}`;
}

interface NewsCategoryDataProps {
  categoryId: NewsCategory;
}

export default function NewsCategoryData({ categoryId }: NewsCategoryDataProps) {
  const { t, lang } = useTranslation();
  const isMobile = useDevice();
  const { term, setTerm } = useRouteSearchTerm();

  const state = useSuspenseNewsState(categoryId);

  useMalformedGuard(state.malformed, "news");

  const linkable = useMemo(() => state.items.filter((item) => safeHref(item.link) !== undefined), [state.items]);

  const paged = usePagedData(linkable, getRowId, isMobile ? MOBILE_PAGE_SIZE : DEFAULT_PAGE_SIZE);

  const rows = useMemo(
    () => paged.pagedData.map((item) => ({ item, id: getRowId(item), href: safeHref(item.link)! })),
    [paged.pagedData],
  );

  return (
    <>
      {state.partial && <PartialNotice />}
      {rows.length === 0 ? (
        <EmptyState
          icon={Search}
          message={t("noResults")}
          action={
            term !== "" ? (
              <Button variant="outline" size="sm" onClick={() => setTerm("")}>
                {t("clear")}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="flex flex-col gap-2">
          <ul className="flex ui-card flex-col divide-y divide-border overflow-hidden">
            {rows.map((row) => (
              <li key={row.id}>
                <a
                  href={row.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t("newsItemLabel", { title: row.item.title, source: row.item.source })}
                  className={ROW_CLASS}
                >
                  <h2 className="min-w-0 ui-body font-medium text-pretty break-words decoration-text-primary/40 underline-offset-4 ui-motion [@media(hover:hover)]:group-hover:underline">
                    {row.item.title}
                  </h2>
                  <div className="flex items-center gap-3 ui-caption md:shrink-0">
                    <span className="max-w-48 break-words md:truncate" title={row.item.source}>
                      {row.item.source}
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5" title={formatDate(row.item.pubDate, lang)}>
                      <Clock size={12} aria-hidden="true" />
                      {formatRelativeTime(row.item.pubDate, t, lang)}
                    </span>
                    <ExternalLink
                      size={14}
                      className="shrink-0 ui-motion [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
                      aria-hidden="true"
                    />
                  </div>
                </a>
              </li>
            ))}
          </ul>
          <Pagination page={paged.page} totalPages={paged.totalPages} onChange={paged.goToPage} />
        </div>
      )}
    </>
  );
}
