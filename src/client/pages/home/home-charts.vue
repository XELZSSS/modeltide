<script lang="ts">
import { registerBar } from "@/client/charts/register";

registerBar();
</script>

<script setup lang="ts">
import { computed } from "vue";
import type { ChartData, ChartOptions } from "chart.js";
import Card from "@/client/components/layout/card.vue";
import CardContent from "@/client/components/layout/card-content.vue";
import CardHeader from "@/client/components/layout/card-header.vue";
import ChartCanvas from "@/client/components/charts/chart-canvas.vue";
import ChartFrame from "@/client/components/charts/chart-frame.vue";
import {
  AXIS_MAX,
  AXIS_STEP,
  CHART_EMPTY_CLASS,
  RANKING_CHART_HEIGHT,
  axisTickStyle,
  cartesianChartOptions,
  ceilToStep,
  seriesColor,
  useChartTheme,
} from "@/client/charts/theme";
import EmptyState from "@/client/components/feedback/empty-state.vue";
import { useTranslation } from "@/client/i18n";
import { formatIndex } from "@/shared/utils";
import { isFiniteNumber } from "@/shared/utils/number";
import { shortModelId } from "@/shared/utils/models";
import { FALLBACK_DASH } from "@/shared/config/ui";
import { cn } from "@/client/utils/cn";
import { useDevice } from "@/client/device";
import type { HomeChartPoint } from "@/shared/types";

const BAR_RADIUS = 3;
const AXIS_LABEL_MAX_CHARS = 15;
const MOBILE_AXIS_LABEL_MAX_CHARS = 16;
const PHONE_ROWS = 7;
const tickLabel = (value: string | number): string => formatIndex(Number(value));

function axisLabel(value: string, maxChars: number): string {
  return value.length > maxChars ? `${value.slice(0, maxChars - 1)}…` : value;
}

const props = defineProps<{ models: HomeChartPoint[] }>();

const { t } = useTranslation();
const theme = useChartTheme();
const isMobile = useDevice();
const rows = computed(() =>
  props.models.filter((model) => isFiniteNumber(model.score)).slice(0, isMobile.value ? PHONE_ROWS : undefined),
);
const fullLabels = computed(() => rows.value.map((m) => shortModelId(m.name) || m.id || FALLBACK_DASH));
const labels = computed(() =>
  fullLabels.value.map((label) =>
    axisLabel(label, isMobile.value ? MOBILE_AXIS_LABEL_MAX_CHARS : AXIS_LABEL_MAX_CHARS),
  ),
);

const valueMax = computed(() => ceilToStep(rows.value.reduce((peak, row) => Math.max(peak, row.score), AXIS_MAX)));

const data = computed<ChartData<"bar">>(() => ({
  labels: labels.value,
  datasets: [
    {
      label: t("score"),
      data: rows.value.map((m) => m.score),
      backgroundColor: seriesColor(theme.value, 0),
      borderRadius: BAR_RADIUS,
      borderSkipped: false,
      categoryPercentage: 0.7,
      barPercentage: 0.9,
    },
  ],
}));

const options = computed<ChartOptions<"bar">>(() =>
  cartesianChartOptions<"bar", "category">(theme.value, {
    interaction: { mode: "index", intersect: false },
    x: {
      type: "category",
      ticks: {
        ...axisTickStyle(theme.value),
        font: { size: 10 },
        autoSkip: false,
        maxRotation: isMobile.value ? 45 : 0,
        minRotation: isMobile.value ? 45 : 0,
      },
      grid: { display: false },
    },
    y: {
      min: 0,
      max: valueMax.value,
      ticks: { ...axisTickStyle(theme.value), stepSize: AXIS_STEP, callback: tickLabel },
    },
    tooltip: {
      callbacks: {
        title: (items) => fullLabels.value[items[0]?.dataIndex ?? -1] ?? "",
        label: (ctx) => {
          const value = ctx.parsed.y;
          return `${ctx.dataset.label}: ${value == null ? FALLBACK_DASH : formatIndex(value)}`;
        },
      },
    },
  }),
);

const caption = computed(() => rows.value.map((m) => `${m.name}: ${formatIndex(m.score)}`).join("; "));
</script>

<template>
  <Card class="h-full">
    <CardContent class="flex h-full flex-col">
      <CardHeader :title="t('intelligenceIndex')" :subtitle="t('artificialSource')" />
      <EmptyState
        v-if="rows.length === 0"
        variant="plain"
        :message="t('noRankingsData')"
        :class="cn(CHART_EMPTY_CLASS, RANKING_CHART_HEIGHT)"
      />
      <ChartFrame v-else :height="RANKING_CHART_HEIGHT">
        <ChartCanvas type="bar" :data="data" :options="options" :aria-label="t('intelligenceIndex')" role="img" />
        <figcaption class="sr-only">{{ caption }}</figcaption>
      </ChartFrame>
    </CardContent>
  </Card>
</template>
