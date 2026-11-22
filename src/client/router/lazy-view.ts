import { lazy, type ComponentType } from "react";

type LazyModule<P> = { default: ComponentType<P> };

export function loadableView<P = Record<string, never>>(load: () => Promise<LazyModule<P>>): ComponentType<P> {
  return lazy(() => load().then((module) => ({ default: module.default })));
}

export function preloadChunk(load: (() => Promise<unknown>) | undefined): void {
  if (load) void load().then(undefined, () => {});
}
