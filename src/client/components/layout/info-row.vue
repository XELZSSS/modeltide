<script setup lang="ts">
import { cn } from "@/client/utils/cn";

defineProps<{ label: string }>();
const classes = cn(
  "flex min-w-0 flex-row items-baseline justify-between gap-3 border-b border-border/60 py-1.5 last:border-0",
);
</script>

<template>
  <div :class="classes">
    <p class="shrink-0 ui-caption">{{ label }}</p>
    <div class="min-w-0 text-right ui-mono-value font-medium break-words md:truncate" v-tooltip><slot /></div>
  </div>
</template>
