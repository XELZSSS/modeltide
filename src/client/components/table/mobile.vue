<script setup lang="ts" generic="T extends object">
import { computed } from "vue";
import { cn } from "@/client/utils/cn";
import type { DataTableColumn, RowListEmits, RowListProps } from "./table-columns.ts";
import { CellView } from "./cell-view";
import ExpandToggle from "./expand-toggle.vue";
import { ExpandedRowPanel } from "./expanded-row-panel.ts";
import { useRowList } from "./use-row-list";

const props = defineProps<RowListProps<T>>();

const emit = defineEmits<RowListEmits>();

interface MobileColumnLayout<T> {
  primaryCol: DataTableColumn<T>;
  mainStatCol?: DataTableColumn<T>;
  secondaryCols: DataTableColumn<T>[];
}

const layout = computed(() => resolveMobileColumns(props.columns));

const { rows, renderExpanded } = useRowList(props);

const CARD_CLASS = cn("ui-card overflow-hidden", "ui-anim-swap", "hoverable:hover:border-text-tertiary/40");
const CARD_CLASS_EXPANDED = cn(
  "ui-card overflow-hidden",
  "ui-anim-swap",
  "hoverable:hover:border-text-tertiary/40",
  "border-text-tertiary/40",
);

function resolveMobileColumns(columns: DataTableColumn<T>[]): MobileColumnLayout<T> {
  const primaryCol = columns.find((col) => !col.hiddenMd)!;
  const others = columns.filter((col) => col !== primaryCol);
  const mainStatCol = others.find((col) => col.mobilePrimary) ?? others.find((col) => !col.hiddenMd);
  return { primaryCol, mainStatCol, secondaryCols: others.filter((col) => !col.hiddenMd && col !== mainStatCol) };
}
</script>

<template>
  <div class="flex flex-col gap-3">
    <template v-for="item in rows" :key="item.id">
      <div :class="item.expanded ? CARD_CLASS_EXPANDED : CARD_CLASS">
        <div class="flex min-w-0 items-start gap-2 p-4">
          <ExpandToggle
            v-if="isExpandable"
            :row-id="item.id"
            :row-name="item.name"
            :is-expanded="item.expanded"
            :size="16"
            @toggle-expand="emit('toggleExpand', $event)"
          />
          <div class="flex min-w-0 flex-1 flex-col gap-3">
            <div class="flex min-w-0 items-start gap-2">
              <div class="min-w-0 flex-1">
                <CellView :render="layout.primaryCol.cell" :row="item.row" />
              </div>
              <div v-if="layout.mainStatCol" class="flex max-w-[45%] shrink-0 flex-col items-end gap-0.5">
                <span v-if="layout.mainStatCol.header" class="text-right ui-meta leading-tight">
                  {{ layout.mainStatCol.header }}
                </span>
                <div class="min-w-0 text-right ui-mono-value font-semibold [overflow-wrap:anywhere]">
                  <CellView :render="layout.mainStatCol.cell" :row="item.row" />
                </div>
              </div>
            </div>
            <div
              v-if="layout.secondaryCols.length > 0"
              class="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-border/60 pt-3"
            >
              <div v-for="col in layout.secondaryCols" :key="col.id" class="flex min-w-0 flex-col gap-0.5">
                <span v-if="col.header" class="ui-meta">{{ col.header }}</span>
                <div class="min-w-0 ui-body break-words">
                  <CellView :render="col.cell" :row="item.row" />
                </div>
              </div>
            </div>
          </div>
        </div>
        <ExpandedRowPanel
          v-if="item.expanded && isExpandable"
          :row-id="item.id"
          :row-name="item.name"
          class="border-t border-border bg-bg-secondary"
        >
          <CellView :render="renderExpanded" :row="item.row" />
        </ExpandedRowPanel>
      </div>
    </template>
  </div>
</template>
