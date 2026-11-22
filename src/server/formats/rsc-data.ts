function* traverse(root: unknown): Generator<unknown> {
  const queue: unknown[] = [root];
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head]!;
    queue[head++] = null;
    if (!cur || typeof cur !== "object") continue;
    yield cur;
    if (Array.isArray(cur)) {
      for (const v of cur) {
        if (v !== null && typeof v === "object") queue.push(v);
      }
      continue;
    }
    for (const k in cur) {
      const v = (cur as Record<string, unknown>)[k];
      if (v !== null && typeof v === "object") queue.push(v);
    }
  }
}

function* dataArrays<T>(root: unknown, key: string): Generator<T[]> {
  for (const node of traverse(root)) {
    const raw = (node as Record<string, unknown>)[key];
    if (Array.isArray(raw)) yield raw as T[];
  }
}

export function findLongestData<T>(root: unknown, key: string, accept?: (row: T) => boolean): T[] | null {
  let best: T[] | null = null;
  for (const rows of dataArrays<T>(root, key)) {
    const first = rows[0];
    if (first === undefined) continue;
    if (accept !== undefined && !accept(first)) continue;
    if (best === null || rows.length > best.length) best = rows;
  }
  return best;
}
