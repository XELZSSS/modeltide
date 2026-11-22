import { createStore } from "@/client/utils/store";
import { THEME_MODES, type ThemeMode } from "@/shared/types";
import type { Lang } from "@/shared/i18n";
import { SETTINGS_STORAGE_VERSION, STORAGE_KEYS } from "@/shared/config";
import { loadPersistedState, persistState, syncStorageEvents } from "./storage";

const VERSION = SETTINGS_STORAGE_VERSION;

interface SettingsState {
  themeMode: ThemeMode;
  lang: Lang;
  setLang: (lang: Lang) => void;
  setThemeMode: (mode: ThemeMode) => void;
}

interface PersistedSettings {
  themeMode?: unknown;
  lang?: unknown;
}

function isThemeMode(value: unknown): value is ThemeMode {
  return THEME_MODES.some((mode) => mode === value);
}

function isLang(value: unknown): value is Lang {
  return value === "zh" || value === "en";
}

const DEFAULT_THEME_MODE: ThemeMode = "system";

function initialLang(): Lang {
  return navigator.language.toLowerCase().startsWith("en") ? "en" : "zh";
}

function readSettings(): { themeMode: ThemeMode; lang: Lang } {
  const stored = loadPersistedState<PersistedSettings>("local", STORAGE_KEYS.settings, VERSION);
  return {
    themeMode: isThemeMode(stored.themeMode) ? stored.themeMode : DEFAULT_THEME_MODE,
    lang: isLang(stored.lang) ? stored.lang : initialLang(),
  };
}

export const useSettingsStore = createStore<SettingsState>((set) => ({
  ...readSettings(),
  setLang: (lang) => set({ lang }),
  setThemeMode: (themeMode) => set({ themeMode }),
}));

let settingsSyncStarted = false;

export function initSettingsStorageSync(): void {
  if (settingsSyncStarted) return;
  settingsSyncStarted = true;
  persistState<SettingsState>(
    (listener) =>
      useSettingsStore.subscribe((state) => {
        listener(state);
      }),
    () => useSettingsStore.getState(),
    {
      kind: "local",
      key: STORAGE_KEYS.settings,
      version: VERSION,
      snapshot: (store) => ({ themeMode: store.themeMode, lang: store.lang }),
    },
  );
  syncStorageEvents<SettingsState>({
    key: STORAGE_KEYS.settings,
    version: VERSION,
    read: () => useSettingsStore.getState(),
    apply: (_state, persisted) => {
      const stored = persisted as PersistedSettings | undefined;
      if (isThemeMode(stored?.themeMode)) useSettingsStore.setState({ themeMode: stored.themeMode });
      if (isLang(stored?.lang)) useSettingsStore.setState({ lang: stored.lang });
    },
  });
}
