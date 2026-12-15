import { useMemo, type ReactNode } from "react";
import { cn } from "@/client/utils/cn";
import { useTranslation } from "@/client/i18n";
import { useDevice } from "@/client/device";
import { seriesColor, useChartTheme } from "@/client/components/charts/theme";
import Card from "@/client/components/layout/card";
import CardContent from "@/client/components/layout/card-content";
import Dot from "@/client/components/ui/dot";
import CardHeader from "@/client/components/layout/card-header";
import { modelDisplayName } from "@/shared/utils/models";
import type { ArtificialAnalysisModel } from "@/shared/types";
import { computeWinners, modelKeyOf, rowKey, type CompareRow, type Winner } from "@/client/utils/compare-logic";
import { ROW_PADDING } from "@/client/nav/layout";

const CELL = ROW_PADDING;

interface CompareTableProps {
  title?: string;
  rows: CompareRow<ArtificialAnalysisModel>[];
  models: ArtificialAnalysisModel[];
  renderValue: (
    row: CompareRow<ArtificialAnalysisModel>,
    model: ArtificialAnalysisModel,
    winner: Winner | null,
  ) => ReactNode;
}

export default function CompareTable({ title, rows, models, renderValue }: CompareTableProps) {
  const { t } = useTranslation();
  const theme = useChartTheme();
  const isMobile = useDevice();

  const winners = useMemo(() => computeWinners(rows, models, modelKeyOf), [rows, models]);
  const modelKeys = useMemo(() => models.map((model, index) => modelKeyOf(model, index)), [models]);

  const getWinner = (row: CompareRow<ArtificialAnalysisModel>, index: number): Winner | null =>
    winners.get(rowKey(row))?.get(modelKeys[index]!) ?? null;

  if (isMobile) {
    return (
      <div className="flex flex-col gap-3">
        {models.map((model, index) => (
          <Card key={modelKeys[index]}>
            <CardContent compact className="flex flex-col gap-3">
              {title && <CardHeader title={title} className="mb-0" />}
              <p className="flex items-center gap-2 ui-body font-medium" title={modelDisplayName(model)}>
                <Dot size="sm" color={seriesColor(theme, index)} />
                <span className="min-w-0 break-words md:truncate">{modelDisplayName(model)}</span>
              </p>
              <div className="flex flex-col gap-2">
                {rows.map((row) => (
                  <div key={rowKey(row)} className="flex items-center justify-between gap-3">
                    <span className="ui-caption">{row.label}</span>
                    {renderValue(row, model, getWinner(row, index))}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-0 sm:p-0">
        {title && (
          <div className="px-4 pt-4">
            <CardHeader title={title} className="mb-3" />
          </div>
        )}
        <div className="w-full min-w-0">
          <table className="w-full table-fixed ui-body">
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className={cn(CELL, "sticky left-0 z-10 w-[42%] bg-bg-card text-left ui-table-header")}>
                  {t("metric")}
                </th>
                {models.map((model, index) => (
                  <th
                    key={modelKeys[index]}
                    scope="col"
                    className={cn(CELL, "text-right ui-table-header")}
                    title={modelDisplayName(model)}
                  >
                    <span className="flex items-center justify-end gap-2">
                      <Dot size="sm" color={seriesColor(theme, index)} />
                      <span className="min-w-0 break-words md:truncate">{modelDisplayName(model)}</span>
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={rowKey(row)} className="border-b border-border last:border-b-0">
                  <th scope="row" className={cn(CELL, "sticky left-0 z-10 bg-bg-card text-left ui-table-header")}>
                    {row.label}
                  </th>
                  {models.map((model, index) => (
                    <td key={modelKeys[index]} className={cn(CELL, "ui-body", "text-right")}>
                      {renderValue(row, model, getWinner(row, index))}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
