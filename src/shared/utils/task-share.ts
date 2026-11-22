import type { TaskSlice } from "@/shared/types/app";

const TASK_SLICE_LIMIT = 5;

export const OTHER_TASK_KEY = "__other__";
export const UNTAGGED_TASK_KEY = "__untagged__";

export function aggregateTaskShare(models: readonly { task: string | null | undefined }[]): {
  slices: TaskSlice[];
  total: number;
} {
  const counts = new Map<string, number>();
  let untagged = 0;
  for (const model of models) {
    const task = typeof model.task === "string" ? model.task.trim() : "";
    if (!task) {
      untagged += 1;
      continue;
    }
    counts.set(task, (counts.get(task) ?? 0) + 1);
  }
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  let total = untagged;
  const slices: TaskSlice[] = [];
  let tailTotal = 0;
  for (let i = 0; i < ranked.length; i++) {
    const [key, count] = ranked[i]!;
    total += count;
    if (i < TASK_SLICE_LIMIT) slices.push({ key, total: count });
    else tailTotal += count;
  }
  if (untagged > 0) slices.push({ key: UNTAGGED_TASK_KEY, total: untagged });
  if (tailTotal > 0) slices.push({ key: OTHER_TASK_KEY, total: tailTotal });
  return { slices, total };
}
