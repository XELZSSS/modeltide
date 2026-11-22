import { LruCache } from "@/client/utils/lru";

const MAX_PARTIAL_POLLS = 5;
const MAX_TRACKED_KEYS = 256;

const partialPollCounts = new LruCache<string, number>(MAX_TRACKED_KEYS);

interface PollQuery {
  queryKey: readonly unknown[];
  state: { data: unknown; dataUpdateCount: number; errorUpdateCount: number };
}

export function partialPollInterval(
  query: PollQuery,
  isPartialData: (data: unknown) => boolean,
  partialRefetchMs: number,
): number | false {
  const pollKey = JSON.stringify(query.queryKey);
  const { state } = query;
  if (!isPartialData(state.data)) {
    partialPollCounts.delete(pollKey);
    return false;
  }
  const settled = state.dataUpdateCount + state.errorUpdateCount;
  const prev = partialPollCounts.get(pollKey);
  const base = prev == null || settled < prev ? settled : prev;
  partialPollCounts.set(pollKey, base);
  if (settled - base >= MAX_PARTIAL_POLLS) {
    partialPollCounts.delete(pollKey);
    return false;
  }
  return partialRefetchMs;
}
