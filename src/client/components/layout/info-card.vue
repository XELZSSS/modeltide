<script setup lang="ts">
import { cn } from "@/client/utils/cn";
import Card from "@/client/components/layout/card.vue";
import CardContent from "@/client/components/layout/card-content.vue";

defineProps<{ title: string }>();
const classes = cn("flex min-w-0 flex-col gap-2");
</script>

<template>
  <Card>
    <CardContent>
      <p class="mb-4 ui-card-title">{{ title }}</p>
      <div :class="classes"><slot /></div>
    </CardContent>
  </Card>
</template>
