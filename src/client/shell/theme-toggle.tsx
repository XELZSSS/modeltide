import { Moon, Sun, SunMoon } from "@/client/components/ui/icons";
import { useSettingsStore } from "@/client/stores";
import { useTranslation } from "@/client/i18n";
import { ICON_BUTTON } from "@/client/components/ui/interactive-classes";
import type { TranslationKey } from "@/shared/i18n";
import type { ThemeMode } from "@/shared/types";

const NEXT: Record<ThemeMode, ThemeMode> = { light: "dark", dark: "system", system: "light" };
const MODE_LABEL: Record<ThemeMode, TranslationKey> = {
  light: "themeLight",
  dark: "themeDark",
  system: "themeSystem",
};

export default function ThemeToggle() {
  const themeMode = useSettingsStore((state) => state.themeMode);
  const setThemeMode = useSettingsStore((state) => state.setThemeMode);
  const { t } = useTranslation();

  const label = `${t("themeToggle")} · ${t(MODE_LABEL[themeMode])}`;

  return (
    <button
      type="button"
      className={ICON_BUTTON}
      aria-label={label}
      title={label}
      onClick={() => setThemeMode(NEXT[themeMode])}
    >
      {themeMode === "dark" ? (
        <Moon size={16} aria-hidden="true" />
      ) : themeMode === "light" ? (
        <Sun size={16} aria-hidden="true" />
      ) : (
        <SunMoon size={16} aria-hidden="true" />
      )}
    </button>
  );
}
