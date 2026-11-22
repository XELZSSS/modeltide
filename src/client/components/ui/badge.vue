<script setup lang="ts">
import { computed } from "vue";
import { cn } from "@/client/utils/cn";

const props = defineProps<{ class?: string }>();

const classes = computed(() =>
  cn(
    "inline-flex w-fit max-w-full shrink-0 items-center gap-1 overflow-hidden rounded-md border border-transparent bg-secondary px-2 py-0.5 ui-caption font-medium whitespace-nowrap ui-motion",
    props.class,
  ),
);
</script>

<template>
  <span :class="classes">
    <slot />
  </span>
</template>
