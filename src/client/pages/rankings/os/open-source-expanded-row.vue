<script setup lang="ts">
import { useTranslation } from "@/client/i18n";
import { formatShortNumber } from "@/shared/utils";
import OsModelFacts from "@/client/pages/model/os-model-facts.vue";
import type { OpenSourceModelEntry } from "@/shared/types";

defineProps<{ model: OpenSourceModelEntry }>();

const { t } = useTranslation();
</script>

<template>
  <div class="flex min-w-0 flex-col gap-4">
    <p class="ui-caption">
      {{ t("downloads") }}: {{ formatShortNumber(model.downloads, t("notAvailable")) }}
      <span class="mx-1.5 text-text-tertiary">·</span>{{ t("likes") }}:
      {{ formatShortNumber(model.likes, t("notAvailable")) }}
    </p>
    <OsModelFacts :entry="model" />
  </div>
</template>
