import { useSyncExternalStore } from "react";

export interface Store<T extends object> {
  getState: () => T;
  setState: (patch: Partial<T>) => void;
  subscribe: (listener: (state: T) => void) => () => void;
}

export type StoreHook<T extends object> = {
  <U>(selector: (state: T) => U): U;
  (): T;
} & Store<T>;

export function createStore<T extends object>(
  init: (set: (patch: Partial<T>) => void, get: () => T) => T,
): StoreHook<T> {
  const listeners = new Set<(state: T) => void>();
  let state: T;

  const getState = (): T => state;
  const setState = (patch: Partial<T>): void => {
    state = { ...state, ...patch };
    for (const listener of listeners) listener(state);
  };
  const subscribe = (listener: (state: T) => void): (() => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  state = init(setState, getState);

  function useStoreHook(): T;
  function useStoreHook<U>(selector: (state: T) => U): U;
  function useStoreHook<U>(selector?: (state: T) => U): U | T {
    return useSyncExternalStore(subscribe, () => (selector === undefined ? state : selector(state)));
  }

  const hook = useStoreHook as StoreHook<T>;
  hook.getState = getState;
  hook.setState = setState;
  hook.subscribe = subscribe;
  return hook;
}
