import { lazy, Suspense, useMemo } from "react";
import { useTranslation } from "@/client/i18n";
import { SOURCES } from "@/client/nav/sources";
import { formatScore } from "@/shared/utils";
import CompareTable from "./compare-table";
import CompareLayout from "./compare-layout";
import { buildMetricRows } from "@/client/utils/compare-logic";
import { makeWinnerRenderer } from "./winner-renderer";

const CompareRadarChart = lazy(() => import("./compare-radar-chart"));

export default function CompareView() {
  const { t } = useTranslation();

  const metricRows = useMemo(() => buildMetricRows(t), [t]);
  const renderMetric = useMemo(() => makeWinnerRenderer(t, (value) => formatScore(value, t)), [t]);

  return (
    <CompareLayout backTo={SOURCES.aa.backTo} title={t("modelComparison")}>
      {(models) => (
        <div className="flex min-w-0 flex-col gap-4">
          <Suspense fallback={null}>
            <CompareRadarChart models={models} />
          </Suspense>
          <CompareTable rows={metricRows} models={models} renderValue={renderMetric} />
        </div>
      )}
    </CompareLayout>
  );
}
