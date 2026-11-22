import type { ApiDomain } from "./config/api";
import type {
  ArtificialAnalysisModel,
  ClosedReleaseEntry,
  CodingAgentEntry,
  CursorBenchEntry,
  DecisionIndexEntry,
  HomeDashboardData,
  NewsItem,
  OpenSourceModelEntry,
  OpenRouterRankEntry,
  SourcePayload,
} from "./types";
export type { ApiDomain };

interface ApiContract {
  artificialIndex: ArtificialAnalysisModel[];
  homeDashboard: HomeDashboardData;
  news: NewsItem[];
  openSourceModels: OpenSourceModelEntry[];
  closedReleases: ClosedReleaseEntry[];
  openRouterRankings: OpenRouterRankEntry[];
  decisionIndex: DecisionIndexEntry[];
  codingAgentRankings: CodingAgentEntry[];
  cursorBench: CursorBenchEntry[];
}

type MissingPayload<D extends ApiDomain> = ApiContract extends Record<D, unknown> ? D : never;
type ContractOnlyDomain = Exclude<keyof ApiContract, ApiDomain>;

const assertDomainCoverage: [MissingPayload<ApiDomain>] extends [ApiDomain]
  ? [ContractOnlyDomain] extends [never]
    ? true
    : never
  : never = true;
void assertDomainCoverage;

export type PayloadOf<D extends ApiDomain> = ApiContract[D];

export type DomainPayload<D extends ApiDomain> = SourcePayload<PayloadOf<D>>;
