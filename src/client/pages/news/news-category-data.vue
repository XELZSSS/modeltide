<script setup lang="ts">
import { computed } from "vue";
import { Clock, ExternalLink, Search } from "@lucide/vue";
import { useTranslation } from "@/client/i18n";
import { useDevice } from "@/client/device";
import { useSuspenseNewsState } from "@/client/api/view-models";
import { useMalformedGuard } from "@/client/hooks/use-malformed-guard";
import EmptyState from "@/client/components/feedback/empty-state.vue";
import PartialNotice from "@/client/components/feedback/partial-notice.vue";
import Pagination from "@/client/components/navigation/pagination.vue";
import { DEFAULT_PAGE_SIZE, MOBILE_PAGE_SIZE, usePagedData } from "@/client/components/table/paging";
import { formatDate, formatRelativeTime, safeHref } from "@/shared/utils";
import type { NewsCategory, NewsItem } from "@/shared/types";
import { ROW_PADDING } from "@/client/nav/layout";
import { FOCUS_RING } from "@/client/components/ui/interactive-classes";
import Button from "@/client/components/ui/button.vue";
import { useRouteSearchTerm } from "@/client/hooks/use-route-search-term";

const ROW_CLASS = `group flex flex-col gap-1 md:flex-row md:items-start md:justify-between md:gap-4 ${ROW_PADDING} ui-motion ${FOCUS_RING} focus-visible:ring-inset hoverable:hover:bg-surface-hover`;

const props = defineProps<{ categoryId: NewsCategory }>();

const { t, lang } = useTranslation();
const isMobile = useDevice();
const { term, setTerm } = useRouteSearchTerm();

const state = await useSuspenseNewsState(props.categoryId);

useMalformedGuard(() => state.value.malformed, "news");

const paged = usePagedData(
  computed(() => state.value.items.filter((item) => safeHref(item.link) !== undefined)),
  getRowId,
  () => (isMobile.value ? MOBILE_PAGE_SIZE : DEFAULT_PAGE_SIZE),
);

const rows = computed(() =>
  paged.pagedData.value.map((item) => ({ item, id: getRowId(item), href: safeHref(item.link)! })),
);

function getRowId(item: NewsItem): string {
  return item.link || `${item.source}::${item.title}::${item.pubDate}`;
}
</script>

<template>
  <PartialNotice v-if="state.partial" />
  <EmptyState v-if="rows.length === 0" :icon="Search" :message="t('noResults')">
    <template v-if="term !== ''" #action>
      <Button variant="outline" size="sm" @click="setTerm('')">{{ t("clear") }}</Button>
    </template>
  </EmptyState>
  <div v-else class="flex flex-col gap-2">
    <ul class="flex ui-card flex-col divide-y divide-border overflow-hidden">
      <li v-for="row in rows" :key="row.id">
        <a
          :href="row.href"
          target="_blank"
          rel="noopener noreferrer"
          :aria-label="t('newsItemLabel', { title: row.item.title, source: row.item.source })"
          :class="ROW_CLASS"
        >
          <h2
            class="min-w-0 ui-body font-medium text-pretty break-words decoration-text-primary/40 underline-offset-4 ui-motion [@media(hover:hover)]:group-hover:underline"
          >
            {{ row.item.title }}
          </h2>
          <div class="flex items-center gap-3 ui-caption md:shrink-0">
            <span class="max-w-48 break-words md:truncate" v-tooltip="row.item.source">{{ row.item.source }}</span>
            <span class="flex shrink-0 items-center gap-1.5" :title="formatDate(row.item.pubDate, lang)">
              <Clock :size="12" aria-hidden="true" />
              {{ formatRelativeTime(row.item.pubDate, t, lang) }}
            </span>
            <ExternalLink
              :size="14"
              class="shrink-0 ui-motion [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
              aria-hidden="true"
            />
          </div>
        </a>
      </li>
    </ul>
    <Pagination :page="paged.page.value" :total-pages="paged.totalPages.value" @change="paged.goToPage" />
  </div>
</template>
