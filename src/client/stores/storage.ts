import { reportClientWarning } from "@/client/monitoring";

type StorageKind = "local" | "session";

function safeStorage(kind: StorageKind): Storage | null {
  try {
    return kind === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

function readPersisted<T>(storage: Storage | null, key: string, version: number): Partial<T> {
  if (!storage) return {};
  try {
    const raw = storage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as { state?: unknown; version?: unknown } | null;
    if (parsed == null || typeof parsed !== "object") return {};
    if (parsed.version !== version) {
      reportClientWarning("storage", `dropping "${key}": stored version ${String(parsed.version)} != ${version}`);
      return {};
    }
    const state = parsed.state;
    return state != null && typeof state === "object" ? (state as Partial<T>) : {};
  } catch (err) {
    reportClientWarning("storage", err, { key, action: "read" });
    return {};
  }
}

function writePersisted<T>(storage: Storage | null, key: string, version: number, state: T): void {
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify({ state, version }));
  } catch (err) {
    reportClientWarning("storage", err, { key, action: "persist" });
  }
}

const pendingFlushes = new Map<string, () => void>();
const flushTimers = new Map<string, number>();
const FLUSH_DELAY_MS = 250;

function scheduleFlush(key: string, write: () => void): void {
  pendingFlushes.set(key, write);
  if (flushTimers.has(key)) return;
  flushTimers.set(
    key,
    window.setTimeout(() => {
      flushTimers.delete(key);
      const latest = pendingFlushes.get(key);
      pendingFlushes.delete(key);
      latest?.();
    }, FLUSH_DELAY_MS),
  );
}

function flushPersistedWrites(): void {
  for (const timer of flushTimers.values()) window.clearTimeout(timer);
  flushTimers.clear();
  while (pendingFlushes.size > 0) {
    const entries = [...pendingFlushes.entries()];
    pendingFlushes.clear();
    for (const [, write] of entries) write();
  }
}

if (typeof window !== "undefined") window.addEventListener("pagehide", flushPersistedWrites);

export function loadPersistedState<T>(kind: StorageKind, key: string, version: number): Partial<T> {
  return readPersisted<T>(safeStorage(kind), key, version);
}

interface PersistSpec<TState extends object> {
  kind: StorageKind;
  key: string;
  version: number;
  snapshot: (state: TState) => unknown;
}

export function persistState<TState extends object>(
  subscribe: (listener: (state: TState) => void) => () => void,
  read: () => TState,
  spec: PersistSpec<TState>,
): () => void {
  const storage = safeStorage(spec.kind);
  const unsubscribe = subscribe(() =>
    scheduleFlush(spec.key, () => writePersisted(storage, spec.key, spec.version, spec.snapshot(read()))),
  );
  return unsubscribe;
}

interface StorageEventSpec<TState extends object> {
  key: string;
  version: number;
  apply: (state: TState, persisted: unknown) => void;
  read: () => TState;
}

export function syncStorageEvents<TState extends object>(spec: StorageEventSpec<TState>): () => void {
  const listener = (event: StorageEvent): void => {
    if (event.key !== spec.key || event.newValue == null) return;
    try {
      const payload = JSON.parse(event.newValue) as { state?: unknown; version?: unknown } | null;
      if (payload == null || typeof payload !== "object" || payload.version !== spec.version) return;
      spec.apply(spec.read(), payload.state);
    } catch (err) {
      reportClientWarning("storage", err, { key: spec.key, action: "storage-event" });
    }
  };
  window.addEventListener("storage", listener);
  return () => window.removeEventListener("storage", listener);
}

interface StoreLike<TState extends object> {
  getState: () => TState;
  setState: (patch: Partial<TState>) => void;
  subscribe: (listener: (state: TState) => void) => () => void;
}

export interface StoreSyncSpec<TState extends object> extends PersistSpec<TState> {
  store: StoreLike<TState>;
  apply: (state: TState, persisted: unknown) => void;
}

const startedStores = new WeakSet<object>();

export function initStoreSync<TState extends object>(spec: StoreSyncSpec<TState>): void {
  if (startedStores.has(spec.store)) return;
  startedStores.add(spec.store);
  persistState<TState>(
    (listener) =>
      spec.store.subscribe((state) => {
        listener(state);
      }),
    () => spec.store.getState(),
    spec,
  );
  syncStorageEvents<TState>({
    key: spec.key,
    version: spec.version,
    read: () => spec.store.getState(),
    apply: spec.apply,
  });
}
