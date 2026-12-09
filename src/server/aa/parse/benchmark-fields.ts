import { BENCHMARK_KEYS, type BenchmarkKey } from "@/shared/config";

const BENCHMARK_WIRE_NAMES = {
  gpqa: "gpqa",
  hle: "hle",
  hle_diamond: "hleDiamond",
  aime_2025: "aime25",
  gdpval: "gdpval",
  gdp_pdf: "gdpPdfAllPass",
  scicode: "scicode",
  livecodebench: "livecodebench",
  ifbench: "ifbench",
  lcr: "lcr",
  mlcr: "mlcrOverall",
  tau2: "tau2",
  tau_banking: "tauBanking",
  terminalbench_v2_1: "terminalBench21",
  terminalbench_hard: "terminalbenchHard",
  terminalbench_v4_0: "terminalBench40",
  terminalbench_v4_1: "terminalBench41",
  terminalbench_science: "terminalBenchScience",
  critpt: "critpt",
  critpt_v2_hard: "critptAgenticHard",
  frontiercode_2_0: "frontierCode20",
  frontiercode: "frontierCode",
  apex_agents: "apexAgents",
  briefcase_elo: "briefcaseElo",
  itbench_sre: "itbenchSre",
  cwe_bench: "cweBench",
  cyber_index: "cyberIndex",
  deepsec_bench: "deepsecBench",
  mmmu_pro: "mmmuPro",
  automation_bench: "automationBenchPartialScore",
  enterprise_ops_gym: "enterpriseOpsGym",
  healthbench: "healthbench",
  healthbench_professional: "healthbenchProfessional",
  harvey_lab: "harveyLab",
  frontierphysics: "frontierphysics",
  omniscience: "omniscience",
  code2video_elo: "code2videoElo",
  aa_3d: "aa3dElo",
  mka: "mkaClimbWsr",
  vials: "vials-aa",
} as const satisfies Record<BenchmarkKey, string>;

export type BenchmarkWireName = (typeof BENCHMARK_WIRE_NAMES)[BenchmarkKey];

export function benchmarkWireName(key: BenchmarkKey): BenchmarkWireName {
  return BENCHMARK_WIRE_NAMES[key];
}

const LEADERBOARD_EXCLUDED = new Set<BenchmarkKey>(["cyber_index", "deepsec_bench", "cwe_bench"]);

const MODELS_EXCLUDED = new Set<BenchmarkKey>([...LEADERBOARD_EXCLUDED, "briefcase_elo"]);

export const LEADERBOARD_BENCHMARK_KEYS: readonly BenchmarkKey[] = BENCHMARK_KEYS.filter(
  (key) => !LEADERBOARD_EXCLUDED.has(key),
);

const SCORE_KEY_TABLE = {
  gpqa: "gpqa-diamond",
  hle: "humanitys-last-exam",
  hle_diamond: "hle-diamond",
  aime_2025: "aime-2025",
  gdpval: "gdpval-aa-normalized",
  gdp_pdf: "gdp-pdf",
  scicode: "scicode",
  livecodebench: "livecodebench",
  ifbench: "ifbench",
  lcr: "artificial-analysis-long-context-reasoning",
  mlcr: "mlcr-aa",
  tau2: "tau2-bench",
  tau_banking: "tau3-banking",
  terminalbench_v2_1: "terminalbench-2-1",
  terminalbench_hard: "terminalbench-hard",
  terminalbench_v4_0: "terminalbench-4-0",
  terminalbench_v4_1: "terminalbench-4-1",
  terminalbench_science: "terminal-bench-science",
  critpt: "critpt",
  critpt_v2_hard: "critpt-v2-hard",
  frontiercode_2_0: "frontiercode-2-0",
  frontiercode: "frontiercode",
  apex_agents: "apex-agents-aa",
  briefcase_elo: "aa-briefcase",
  itbench_sre: "itbench-aa",
  mmmu_pro: "mmmu-pro",
  automation_bench: "automationbench-aa",
  enterprise_ops_gym: "enterprise-ops-gym-aa",
  healthbench: "healthbench",
  healthbench_professional: "healthbench-professional",
  harvey_lab: "harvey-lab-aa",
  frontierphysics: "frontierphysics",
  code2video_elo: "code2video-aa",
  mka: "mka",
  vials: "vials-aa",
  aa_3d: "aa-3d",
} as const satisfies Partial<Record<BenchmarkKey, string>>;

export type LeaderboardScoreKey = (typeof SCORE_KEY_TABLE)[keyof typeof SCORE_KEY_TABLE];

export const LEADERBOARD_SCORE_KEYS: Partial<Record<BenchmarkKey, LeaderboardScoreKey>> = SCORE_KEY_TABLE;

const MODELS_BENCHMARKS: readonly BenchmarkKey[] = BENCHMARK_KEYS.filter((key) => !MODELS_EXCLUDED.has(key));

export const modelsBenchmarkWireNames: readonly BenchmarkWireName[] = MODELS_BENCHMARKS.map(benchmarkWireName);
export const omniscienceBenchmarkWireNames: readonly BenchmarkWireName[] = BENCHMARK_KEYS.map(benchmarkWireName);
