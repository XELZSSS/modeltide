import { useTranslation } from "@/client/i18n";
import Notice from "@/client/components/feedback/notice";

export default function PartialNotice() {
  const { t } = useTranslation();
  return <Notice>{t("partialDataNotice")}</Notice>;
}
