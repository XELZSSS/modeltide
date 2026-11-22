import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  ArcElement,
  BarController,
  BarElement,
  DoughnutController,
  PointElement,
  LineElement,
  Filler,
  RadialLinearScale,
  RadarController,
  Tooltip,
  Legend,
} from "chart.js";
import { applyChartDefaults } from "./theme";

applyChartDefaults(ChartJS);

function registerChart(...elements: Parameters<(typeof ChartJS)["register"]>[number][]): void {
  (ChartJS.register as (...args: unknown[]) => void)(...elements);
  applyChartDefaults(ChartJS);
}

export function registerBar(): void {
  registerChart(BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend);
}
export function registerDoughnut(): void {
  registerChart(DoughnutController, ArcElement, Tooltip, Legend);
}
export function registerRadar(): void {
  registerChart(RadarController, RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend);
}
