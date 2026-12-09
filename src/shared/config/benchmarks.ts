import type { TranslationKey } from "@/shared/i18n";
import type { BenchmarkKey } from "@/shared/types/benchmark";

export const ABSOLUTE_SCORE_BENCHMARKS = new Set<BenchmarkKey>([
  "briefcase_elo",
  "cyber_index",
  "gdpval",
  "omniscience",
  "code2video_elo",
  "aa_3d",
]);

type BenchmarkScale = "ratio" | "index";

export function benchmarkScaleOf(key: string): BenchmarkScale {
  return ABSOLUTE_SCORE_BENCHMARKS.has(key as BenchmarkKey) ? "index" : "ratio";
}

export const BENCHMARK_LABELS: Record<BenchmarkKey, TranslationKey> = {
  gpqa: "benchmarkGpqa",
  hle: "benchmarkHle",
  hle_diamond: "benchmarkHleDiamond",
  aime_2025: "benchmarkAime2025",
  gdpval: "benchmarkGdpval",
  gdp_pdf: "benchmarkGdpPdf",
  scicode: "benchmarkScicode",
  livecodebench: "benchmarkLivecodebench",
  ifbench: "benchmarkIfbench",
  lcr: "benchmarkLcr",
  mlcr: "benchmarkMlcr",
  tau2: "benchmarkTau2",
  tau_banking: "benchmarkTauBanking",
  terminalbench_v2_1: "benchmarkTerminalbenchV2_1",
  terminalbench_hard: "benchmarkTerminalbenchHard",
  terminalbench_v4_0: "benchmarkTerminalbenchV4_0",
  terminalbench_v4_1: "benchmarkTerminalbenchV4_1",
  terminalbench_science: "benchmarkTerminalbenchScience",
  critpt: "benchmarkCritpt",
  critpt_v2_hard: "benchmarkCritptV2Hard",
  frontiercode_2_0: "benchmarkFrontiercode2_0",
  frontiercode: "benchmarkFrontiercode",
  apex_agents: "benchmarkApexAgents",
  briefcase_elo: "benchmarkBriefcaseElo",
  itbench_sre: "benchmarkItbenchSre",
  cwe_bench: "benchmarkCweBench",
  cyber_index: "benchmarkCyberIndex",
  deepsec_bench: "benchmarkDeepsecBench",
  mmmu_pro: "benchmarkMmmuPro",
  automation_bench: "benchmarkAutomationBench",
  enterprise_ops_gym: "benchmarkEnterpriseOpsGym",
  healthbench: "benchmarkHealthbench",
  healthbench_professional: "benchmarkHealthbenchProfessional",
  harvey_lab: "benchmarkHarveyLab",
  frontierphysics: "benchmarkFrontierphysics",
  omniscience: "benchmarkOmniscience",
  code2video_elo: "benchmarkCode2videoElo",
  aa_3d: "benchmarkAa3dElo",
  mka: "benchmarkMka",
  vials: "benchmarkVials",
};

type BenchmarkGroupId = "knowledge" | "coding" | "terminal" | "safety" | "generation";

export const BENCHMARK_GROUPS: readonly { readonly id: BenchmarkGroupId; readonly labelKey: TranslationKey }[] = [
  { id: "knowledge", labelKey: "benchmarkGroupKnowledge" },
  { id: "coding", labelKey: "benchmarkGroupCoding" },
  { id: "terminal", labelKey: "benchmarkGroupTerminal" },
  { id: "safety", labelKey: "benchmarkGroupSafety" },
  { id: "generation", labelKey: "benchmarkGroupGeneration" },
];

export const BENCHMARK_GROUP_OF: Record<BenchmarkKey, BenchmarkGroupId> = {
  gpqa: "knowledge",
  hle: "knowledge",
  hle_diamond: "knowledge",
  gdpval: "knowledge",
  gdp_pdf: "knowledge",
  omniscience: "knowledge",
  mmmu_pro: "knowledge",
  lcr: "knowledge",
  ifbench: "knowledge",
  briefcase_elo: "knowledge",
  aime_2025: "knowledge",
  healthbench: "knowledge",
  healthbench_professional: "knowledge",
  harvey_lab: "knowledge",
  frontierphysics: "knowledge",
  mlcr: "knowledge",
  scicode: "coding",
  critpt: "coding",
  critpt_v2_hard: "coding",
  frontiercode_2_0: "coding",
  apex_agents: "coding",
  itbench_sre: "coding",
  automation_bench: "coding",
  tau2: "coding",
  tau_banking: "coding",
  livecodebench: "coding",
  enterprise_ops_gym: "coding",
  frontiercode: "coding",
  terminalbench_v2_1: "terminal",
  terminalbench_hard: "terminal",
  terminalbench_v4_0: "terminal",
  terminalbench_v4_1: "terminal",
  terminalbench_science: "terminal",
  cwe_bench: "safety",
  cyber_index: "safety",
  deepsec_bench: "safety",
  code2video_elo: "generation",
  aa_3d: "generation",
  mka: "knowledge",
  vials: "knowledge",
};
