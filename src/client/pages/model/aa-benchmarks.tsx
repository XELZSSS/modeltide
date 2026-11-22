import { useMemo } from "react";
import { useTranslation } from "@/client/i18n";
import type { ArtificialAnalysisModel } from "@/shared/types";
import { benchmarkLabel, formatRatio, formatScore } from "@/shared/utils";
import {
  BENCHMARK_GROUPS,
  BENCHMARK_GROUP_OF,
  BENCHMARK_KEYS,
  benchmarkScaleOf,
  type BenchmarkKey,
} from "@/shared/config";
import { DETAIL_BLOCK_GAP } from "@/client/nav/layout";
import StatGrid from "@/client/components/layout/stat-grid";
import StatCard from "@/client/components/layout/stat-card";
import PageSection from "@/client/components/layout/page-section";

interface BenchmarkCell {
  key: BenchmarkKey;
  value: number;
}

interface AaBenchmarksProps {
  model: ArtificialAnalysisModel;
  omit?: readonly BenchmarkKey[];
}

export default function AaBenchmarks({ model, omit = [] }: AaBenchmarksProps) {
  const { t } = useTranslation();

  const groups = useMemo(
    () =>
      BENCHMARK_GROUPS.map((group) => {
        const ratio: BenchmarkCell[] = [];
        const index: BenchmarkCell[] = [];
        for (const key of BENCHMARK_KEYS) {
          if (BENCHMARK_GROUP_OF[key] !== group.id || omit.includes(key)) continue;
          const value = model.benchmarks[key];
          if (value == null) continue;
          (benchmarkScaleOf(key) === "ratio" ? ratio : index).push({ key, value });
        }
        return { id: group.id, title: t(group.labelKey), ratio, index };
      }).filter((group) => group.ratio.length > 0 || group.index.length > 0),
    [model, omit, t],
  );

  function formatBenchmark(cell: BenchmarkCell): string {
    return benchmarkScaleOf(cell.key) === "ratio" ? formatRatio(cell.value, t) : formatScore(cell.value, t);
  }

  if (groups.length === 0) return null;

  return (
    <div className={DETAIL_BLOCK_GAP}>
      {groups.map((group) => (
        <PageSection key={group.id} title={group.title}>
          <div className={DETAIL_BLOCK_GAP}>
            {group.ratio.length > 0 && (
              <StatGrid columns={4}>
                {group.ratio.map((cell) => (
                  <StatCard key={cell.key} label={benchmarkLabel(cell.key, t)}>
                    {formatBenchmark(cell)}
                  </StatCard>
                ))}
              </StatGrid>
            )}
            {group.index.length > 0 && (
              <StatGrid columns={4}>
                {group.index.map((cell) => (
                  <StatCard key={cell.key} label={benchmarkLabel(cell.key, t)}>
                    {formatBenchmark(cell)}
                  </StatCard>
                ))}
              </StatGrid>
            )}
          </div>
        </PageSection>
      ))}
    </div>
  );
}
