import { useSoftNotFound } from "@/client/router/document-meta";

interface ModelLookup<T> {
  model: T | null;
  partial: boolean;
  miss: boolean;
}

export function useModelLookup<T>(model: T | undefined | null, partial: boolean): ModelLookup<T> {
  const found = model ?? null;
  const miss = found === null && !partial;
  useSoftNotFound(miss);
  return { model: found, partial, miss };
}
