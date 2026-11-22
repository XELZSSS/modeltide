<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import LoadingDots from "@/client/components/ui/loading-dots.vue";
import { MOTION_FAST_MS } from "@/client/motion";

const visible = ref(false);
let timer: ReturnType<typeof setTimeout> | null = null;

onMounted(() => {
  timer = setTimeout(() => {
    timer = null;
    visible.value = true;
  }, MOTION_FAST_MS);
});

onUnmounted(() => {
  if (timer === null) return;
  clearTimeout(timer);
  timer = null;
});
</script>

<template>
  <LoadingDots v-if="visible" class="text-text-tertiary" />
</template>
