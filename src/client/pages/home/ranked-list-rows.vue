<script setup lang="ts" generic="T extends { label: string; valueLabel?: string; color?: string }">
defineProps<{ rows: T[] }>();
</script>

<template>
  <div class="flex flex-1 flex-col justify-between">
    <div v-for="(row, i) in rows" :key="`${row.label}#${i + 1}`" class="flex min-h-10 min-w-0 items-center gap-3">
      <span class="w-6 shrink-0 text-center ui-meta font-medium tabular-nums">
        {{ i + 1 }}
      </span>
      <slot name="label" :row="row">
        <span class="min-w-0 flex-1 ui-body break-words md:truncate" v-tooltip="row.label">{{ row.label }}</span>
      </slot>
      <slot name="value" :row="row">
        <span class="shrink-0 ui-mono-value">{{ row.valueLabel }}</span>
      </slot>
    </div>
  </div>
</template>
