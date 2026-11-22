<script setup lang="ts">
import { computed } from "vue";
import { cn } from "@/client/utils/cn";
import { useTranslation } from "@/client/i18n";

const props = defineProps<{ class?: string }>();

const { t } = useTranslation();

const dotsClass = computed(() => cn("ui-dots", props.class));
const label = computed(() => t("loading"));
</script>

<template>
  <span role="status" aria-live="polite" class="inline-flex items-center">
    <span :class="dotsClass" aria-hidden="true">
      <span />
      <span />
      <span />
    </span>
    <span class="sr-only">{{ label }}</span>
  </span>
</template>
