import { useMemo } from "react";
import { useTranslation } from "@/client/i18n";
import { formatDollar } from "@/shared/utils";
import CompareTable from "./compare-table";
import Estimator from "./estimator";
import { rankingTabHref } from "@/client/nav/sources";
import CompareLayout from "./compare-layout";
import { buildPriceRows } from "@/client/utils/compare-logic";
import { makeWinnerRenderer } from "./winner-renderer";

export default function PriceCompareView() {
  const { t } = useTranslation();

  const priceRows = useMemo(() => buildPriceRows(t), [t]);
  const backTo = rankingTabHref("modelRankings", "pricing");
  const renderPrice = useMemo(() => makeWinnerRenderer(t, (value) => formatDollar(value, t)), [t]);

  return (
    <CompareLayout backTo={backTo} title={t("priceComparison")}>
      {(models) => (
        <>
          <p className="ui-meta">{t("priceUnitNote")}</p>
          <div className="grid min-w-0 grid-cols-1 items-stretch gap-4 lg:grid-cols-2">
            <CompareTable title={t("priceBreakdown")} rows={priceRows} models={models} renderValue={renderPrice} />
            <Estimator models={models} />
          </div>
        </>
      )}
    </CompareLayout>
  );
}
