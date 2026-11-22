import { useMemo } from "react";
import Card from "@/client/components/layout/card";
import CardContent from "@/client/components/layout/card-content";
import CardHeader from "@/client/components/layout/card-header";
import { useTranslation } from "@/client/i18n";
import EmptyState from "@/client/components/feedback/empty-state";
import RankedListRows from "./ranked-list-rows";
import type { CodingAgentEntry } from "@/shared/types";
import type { TFunction } from "@/shared/i18n";

interface AgentRow {
  label: string;
  valueLabel: string;
  creatorName: string | null;
  model: string | null;
}

interface CodingAgentsSectionProps {
  agents: CodingAgentEntry[];
}

function wholeIndex(score: number): number {
  return Math.round(score);
}

function tooltipOf(row: AgentRow, t: TFunction): string {
  const model = row.model == null ? "" : ` — ${row.model}`;
  return `${row.label}${model} · ${t("codingAgentIndex")}: ${row.valueLabel}`;
}

export default function CodingAgentsSection({ agents }: CodingAgentsSectionProps) {
  const { t } = useTranslation();

  const rows = useMemo<AgentRow[]>(
    () =>
      agents.map((entry) => ({
        label: entry.agent,
        valueLabel: String(wholeIndex(entry.score)),
        creatorName: entry.creator,
        model: entry.model,
      })),
    [agents],
  );

  return (
    <Card className="h-full">
      <CardContent className="flex h-full flex-col">
        <CardHeader title={t("codingAgents")} subtitle={t("artificialSource")} />
        {rows.length === 0 ? (
          <EmptyState variant="plain" compact className="min-h-50" message={t("notAvailable")} />
        ) : (
          <RankedListRows
            rows={rows}
            renderLabel={(row) => (
              <div className="min-w-0 flex-1">
                <p className="ui-body break-words md:truncate" title={tooltipOf(row, t)}>
                  {row.label}
                  {row.creatorName ? <span className="ui-caption">({row.creatorName})</span> : null}
                </p>
                <p className="ui-caption break-words md:truncate">{row.model ?? t("notAvailable")}</p>
              </div>
            )}
          />
        )}
      </CardContent>
    </Card>
  );
}
