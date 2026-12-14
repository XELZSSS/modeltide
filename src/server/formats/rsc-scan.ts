export function takeValue<T>(results: (T[] | null)[], mi: number, value: T[] | null): boolean {
  if (value === null || value.length === 0) return false;
  results[mi] = value;
  return true;
}
