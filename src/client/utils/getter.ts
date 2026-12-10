export type Getter<T> = T | (() => T);

export function valueOf<T>(v: Getter<T>): T {
  return typeof v === "function" ? (v as () => T)() : v;
}
