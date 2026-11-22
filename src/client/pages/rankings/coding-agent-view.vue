<script setup lang="ts">
import { computed } from "vue";
import type { CodingAgentEntry } from "@/shared/types";
import type { TFunction } from "@/shared/i18n";
import { rankMapOf } from "@/shared/utils/models";

import RankedTableView from "@/client/components/table/ranked-table-view.vue";
import { col, modelNameCol, monoCol, type DataTableColumn } from "@/client/components/table/table-columns.ts";
const props = defineProps<{ rows: CodingAgentEntry[] }>();

const ranks = computed(() => rankMapOf(props.rows, (row) => row.id));
const rankOf = (row: CodingAgentEntry): number | null => ranks.value.get(row.id) ?? null;

function buildColumns(t: TFunction): DataTableColumn<CodingAgentEntry>[] {
  return [
    modelNameCol(t("codingAgents"), (row) => row.agent, { rankOf }),
    col("creator", t("creator"), (row) => row.creator ?? t("notAvailable"), { hiddenMd: true }),
    col("model", t("model"), (row) => row.model ?? t("notAvailable")),
    monoCol("score", t("codingAgentIndex"), (row) => String(Math.round(row.score)), {
      emphasis: "strong",
      mobilePrimary: true,
    }),
  ];
}

const getRowId = (row: CodingAgentEntry): string => row.id;
const getSearchFields = (row: CodingAgentEntry): string[] =>
  row.creator == null ? [row.agent] : [row.agent, row.creator];
</script>

<template>
  <RankedTableView
    :rows="rows"
    caption-key="codingAgentRankings"
    :get-row-id="getRowId"
    :get-search-fields="getSearchFields"
    :build-body-columns="buildColumns"
  />
</template>
