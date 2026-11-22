<script setup lang="ts">
import { useQueryClient } from "@tanstack/vue-query";
import ErrorBoundary from "@/client/components/feedback/error-boundary.vue";
import DelayedDots from "@/client/components/feedback/delayed-dots.vue";

const queryClient = useQueryClient();

function reset(): void {
  void queryClient.resetQueries({ predicate: (query) => query.state.status === "error" });
}
</script>

<template>
  <ErrorBoundary :reset="reset">
    <slot />
    <template #fallback>
      <div class="flex min-h-[50vh] items-center justify-center">
        <DelayedDots />
      </div>
    </template>
  </ErrorBoundary>
</template>
