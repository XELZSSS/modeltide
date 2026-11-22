import { noteCacheStat } from "./stats";

class SingleFlight {
  private map = new Map<string, Promise<unknown>>();

  constructor(private onCoalesce?: () => void) {}

  get<T>(vk: string): Promise<T> | undefined {
    return this.map.get(vk) as Promise<T> | undefined;
  }

  insert<T>(vk: string, p: Promise<T>): Promise<T> {
    this.map.set(vk, p);
    return p;
  }

  release(vk: string, p: Promise<unknown>): void {
    if (this.map.get(vk) === p) this.map.delete(vk);
  }

  runShared<T>(vk: string, load: () => Promise<T>): Promise<T> {
    const pending = this.get<T>(vk);
    if (pending) {
      this.onCoalesce?.();
      return pending;
    }
    const settled = load().finally(() => this.release(vk, settled));
    return this.insert(vk, settled);
  }

  clear(): void {
    this.map.clear();
  }
}

export const sharedInflight = new SingleFlight();

export const sharedReads = new SingleFlight(() => noteCacheStat("kvReadsCoalesced"));
