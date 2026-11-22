import { Languages, SunMoon } from "@/client/components/ui/icons";
import { useTranslation } from "@/client/i18n";
import { useSettingsStore } from "@/client/stores";
import Sheet from "@/client/components/ui/sheet";
import SheetBody from "@/client/components/ui/sheet-body";
import SheetHeader from "@/client/components/ui/sheet-header";
import SettingsSegmented from "./settings-segmented";

interface SettingsSheetProps {
  open: boolean;
  onClose: () => void;
}

export default function SettingsSheet({ open, onClose }: SettingsSheetProps) {
  const { t, lang, setLang } = useTranslation();
  const themeMode = useSettingsStore((state) => state.themeMode);
  const setThemeMode = useSettingsStore((state) => state.setThemeMode);

  const languageOptions = [
    { value: "zh", label: t("langZh") },
    { value: "en", label: t("langEn") },
  ];

  const themeOptions = [
    { value: "system", label: t("themeSystem") },
    { value: "light", label: t("themeLight") },
    { value: "dark", label: t("themeDark") },
  ];

  return (
    <Sheet open={open} label={t("settings")} onClose={onClose}>
      <SheetBody>
        <SheetHeader title={t("settings")} onClose={onClose} />

        <div className="divide-y divide-border">
          <div className="flex items-center justify-between gap-3 py-3">
            <div className="flex min-w-0 items-center gap-2">
              <span className="shrink-0 text-text-secondary">
                <Languages size={16} aria-hidden="true" />
              </span>
              <p className="ui-body">{t("language")}</p>
            </div>
            <SettingsSegmented
              label={t("language")}
              idPrefix="language"
              value={lang}
              options={languageOptions}
              onChange={(value) => {
                if (value === "zh" || value === "en") setLang(value);
              }}
            />
          </div>
          <div className="flex items-center justify-between gap-3 py-3">
            <div className="flex min-w-0 items-center gap-2">
              <span className="shrink-0 text-text-secondary">
                <SunMoon size={16} aria-hidden="true" />
              </span>
              <p className="ui-body">{t("themeToggle")}</p>
            </div>
            <SettingsSegmented
              label={t("themeToggle")}
              idPrefix="theme"
              value={themeMode}
              options={themeOptions}
              onChange={(value) => {
                if (value === "system" || value === "light" || value === "dark") setThemeMode(value);
              }}
            />
          </div>
        </div>
      </SheetBody>
    </Sheet>
  );
}
