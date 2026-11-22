<script setup lang="ts">
import { computed } from "vue";
import { useSuspenseOpenRouterRankings } from "@/client/api/view-models";
import TabStateShell from "@/client/components/navigation/tab-state-shell.vue";
import OpenRouterRankingsView from "./openrouter-rankings-view.vue";
import { servedRankEntries } from "@/shared/config/time";

const state = await useSuspenseOpenRouterRankings();
const tabState = computed(() => ({ ...state.value, items: servedRankEntries(state.value.items) }));
</script>

<template>
  <TabStateShell :state="tabState" domain="openRouterRankings">
    <OpenRouterRankingsView :rows="tabState.items" />
  </TabStateShell>
</template>
