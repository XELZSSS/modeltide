<script setup lang="ts" generic="T extends object">
import { computed, ref, useSlots, watch, type VNodeChild } from "vue";
import EmptyState from "@/client/components/feedback/empty-state.vue";
import Pagination from "@/client/components/navigation/pagination.vue";
import Button from "@/client/components/ui/button.vue";
import { useTranslation } from "@/client/i18n";
import { useDevice } from "@/client/device";
import { filterByTerm, foldSearchStr } from "@/client/search/match";
import { useRouteSearchTerm } from "@/client/hooks/use-route-search-term";
import type { DataTableColumn, RowAccessors } from "./table-columns.ts";
import type { TranslationKey } from "@/shared/i18n";
import { DEFAULT_PAGE_SIZE, MOBILE_PAGE_SIZE, usePagedData } from "./paging";
import { rowKeyOf } from "./use-row-list";
import TableBody from "./desktop.vue";
import { TableHeader } from "./table-header.ts";
import MobileTableBody from "./mobile.vue";

const props = defineProps<
  RowAccessors<T> & {
    data: T[];
    columns: DataTableColumn<T>[];
    captionKey: TranslationKey;
    getSearchFields: (row: T) => (string | null | undefined)[];
    renderExpandedRow?: (row: T) => VNodeChild;
  }
>();

defineSlots<{
  expandedRow?: (props: { row: T }) => VNodeChild;
  summary?: (props: { count: number }) => VNodeChild;
}>();

const slots = useSlots();
const isMobile = useDevice();
const { t } = useTranslation();
const { term, setTerm } = useRouteSearchTerm();

const filtered = computed(() => filterByTerm(props.data, term.value, props.getSearchFields));
const foldedTerm = computed(() => foldSearchStr(term.value));
const emptyMessage = computed(() => (foldedTerm.value === "" ? t("noData") : t("noResults")));
const expandedId = ref<string | null>(null);
const isExpandable = computed(() => props.renderExpandedRow != null || slots.expandedRow != null);
const renderExpanded = computed<(row: T) => VNodeChild>(
  () => props.renderExpandedRow ?? ((row: T) => slots.expandedRow?.({ row }) ?? null),
);
const { dedupedData, page, totalPages, pagedData, goToPage } = usePagedData(
  () => filtered.value,
  (row: T) => props.getRowId(row),
  () => (isMobile.value ? MOBILE_PAGE_SIZE : DEFAULT_PAGE_SIZE),
  () => foldedTerm.value,
);

const expandedRowGone = computed(
  () =>
    expandedId.value != null &&
    !pagedData.value.some((row, index) => rowKeyOf(props.getRowId, row, index) === expandedId.value),
);

watch(
  expandedRowGone,
  (gone) => {
    if (gone) expandedId.value = null;
  },
  { immediate: true },
);

const bodyBindings = computed(() => ({
  pagedData: pagedData.value,
  columns: props.columns,
  getRowId: props.getRowId,
  getRowName: props.getRowName,
  isExpandable: isExpandable.value,
  expandedRowId: expandedId.value,
  renderExpandedRow: renderExpanded.value,
}));

function handlePageChange(next: number): void {
  goToPage(next);
  expandedId.value = null;
}
</script>

<template>
  <div class="flex min-w-0 flex-col gap-4">
    <slot name="summary" :count="dedupedData.length" />
    <EmptyState v-if="dedupedData.length === 0" :message="emptyMessage">
      <template v-if="foldedTerm !== ''" #action>
        <Button variant="outline" size="sm" @click="setTerm('')">{{ t("clear") }}</Button>
      </template>
    </EmptyState>
    <template v-else>
      <MobileTableBody v-if="isMobile" v-bind="bodyBindings" @toggle-expand="expandedId = $event" />
      <div v-else class="ui-card overflow-x-auto overflow-y-clip">
        <table class="w-full table-fixed ui-body">
          <caption class="sr-only">
            {{ t(captionKey) }}
          </caption>
          <TableHeader :columns="columns" :is-expandable="isExpandable" />
          <TableBody v-bind="bodyBindings" @toggle-expand="expandedId = $event" />
        </table>
      </div>
      <Pagination :page="page" :total-pages="totalPages" @change="handlePageChange" />
    </template>
  </div>
</template>
