<script setup lang="ts">
import { computed } from "vue";
import { useSuspenseOpenRouterRankings } from "@/client/api/view-models";
import ModelMiss from "@/client/components/feedback/model-miss.vue";
import Notice from "@/client/components/feedback/notice.vue";
import PartialNotice from "@/client/components/feedback/partial-notice.vue";
import { useTranslation } from "@/client/i18n";
import { isRetiredRankEntry } from "@/shared/config/time";
import DetailShell, { findModel } from "./detail-views.vue";
import OrContent from "./openrouter-detail.vue";
import { useModelLookup } from "./use-model-lookup";

const props = defineProps<{ decodedId: string }>();

const { t } = useTranslation();

const state = await useSuspenseOpenRouterRankings();
const { model, partial } = useModelLookup(
  () => findModel(state.value.items, props.decodedId, "id"),
  () => state.value.partial,
);

const retired = computed(() => model.value !== null && isRetiredRankEntry(model.value.expiresAt));
</script>

<template>
  <ModelMiss v-if="!model" :partial="partial" />
  <DetailShell v-else source="or" :title="model.name">
    <Notice v-if="retired">{{ t("rankEntryRetired") }}</Notice>
    <PartialNotice v-if="partial" />
    <OrContent :model="model" />
  </DetailShell>
</template>
