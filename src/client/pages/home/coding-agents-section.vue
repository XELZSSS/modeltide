<script setup lang="ts">
import { computed } from "vue";
import Card from "@/client/components/layout/card.vue";
import CardContent from "@/client/components/layout/card-content.vue";
import CardHeader from "@/client/components/layout/card-header.vue";
import { useTranslation } from "@/client/i18n";
import EmptyState from "@/client/components/feedback/empty-state.vue";
import RankedListRows from "./ranked-list-rows.vue";
import type { CodingAgentEntry } from "@/shared/types";

interface AgentRow {
  label: string;
  valueLabel: string;
  creatorName: string | null;
  model: string | null;
}

const props = defineProps<{ agents: CodingAgentEntry[] }>();

const { t } = useTranslation();

const rows = computed<AgentRow[]>(() =>
  props.agents.map((entry) => ({
    label: entry.agent,
    valueLabel: String(wholeIndex(entry.score)),
    creatorName: entry.creator,
    model: entry.model,
  })),
);

function tooltipOf(row: AgentRow): string {
  const model = row.model == null ? "" : ` — ${row.model}`;
  return `${row.label}${model} · ${t("codingAgentIndex")}: ${row.valueLabel}`;
}
function wholeIndex(score: number): number {
  return Math.round(score);
}
</script>

<template>
  <Card class="h-full">
    <CardContent class="flex h-full flex-col">
      <CardHeader :title="t('codingAgents')" :subtitle="t('artificialSource')" />
      <EmptyState v-if="rows.length === 0" variant="plain" compact class="min-h-50" :message="t('notAvailable')" />
      <RankedListRows v-else :rows="rows">
        <template #label="{ row }">
          <div class="min-w-0 flex-1">
            <p class="ui-body break-words md:truncate" v-tooltip="tooltipOf(row)">
              {{ row.label }}
              <span v-if="row.creatorName" class="ui-caption">({{ row.creatorName }})</span>
            </p>
            <p class="ui-caption break-words md:truncate">{{ row.model ?? t("notAvailable") }}</p>
          </div>
        </template>
      </RankedListRows>
    </CardContent>
  </Card>
</template>
