import { computed, type ComputedRef } from "vue";
import { useSoftNotFound } from "@/client/router/document-meta";

interface ModelLookup<T> {
  model: ComputedRef<T | null>;
  partial: ComputedRef<boolean>;
  miss: ComputedRef<boolean>;
}

export function useModelLookup<T>(model: () => T | undefined | null, partial: () => boolean): ModelLookup<T> {
  const found = computed(() => model() ?? null);
  const degraded = computed(partial);
  const miss = computed(() => found.value === null && !degraded.value);
  useSoftNotFound(miss);
  return { model: found, partial: degraded, miss };
}
