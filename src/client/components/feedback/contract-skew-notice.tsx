import { useContractSkew } from "@/client/api/transport/contract-skew";
import { useTranslation } from "@/client/i18n";
import Notice from "@/client/components/feedback/notice";
import { FOCUS_RING } from "@/client/components/ui/interactive-classes";

export default function ContractSkewNotice() {
  const { t } = useTranslation();
  const skew = useContractSkew();

  if (!skew) return null;

  return (
    <Notice>
      <span>{t("contractSkewNotice")}</span>
      <button
        type="button"
        className={`ml-1 inline-flex min-h-10 shrink-0 items-center px-1 font-medium text-text-primary underline-offset-2 ui-motion md:min-h-9 ${FOCUS_RING} hoverable:hover:underline`}
        onClick={() => window.location.reload()}
      >
        {t("reloadAction")}
      </button>
    </Notice>
  );
}
