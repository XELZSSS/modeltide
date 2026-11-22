import type { TFunction, TranslationKey } from "@/shared/i18n";
import type { ApiDomain } from "@/shared/config/api";
import { ApiClientError, type ClientErrorKind } from "../transport/error";

const KIND_TEXT: Record<ClientErrorKind, { title: TranslationKey; message: TranslationKey }> = {
  "client-abort": { title: "errorAbortedTitle", message: "errorAbortedMessage" },
  timeout: { title: "errorTimeoutTitle", message: "errorTimeoutMessage" },
  "rate-limited": { title: "errorRateLimitedTitle", message: "errorRateLimitedMessage" },
  "upstream-unavailable": { title: "errorUpstreamTitle", message: "errorUpstreamMessage" },
  validation: { title: "errorValidationTitle", message: "errorValidationMessage" },
  "not-found": { title: "errorNotFoundTitle", message: "errorNotFoundMessage" },
  "method-not-allowed": { title: "errorMethodTitle", message: "errorMethodMessage" },
  internal: { title: "errorInternalTitle", message: "errorInternalMessage" },
  malformed: { title: "errorMalformedTitle", message: "errorMalformedMessage" },
  network: { title: "errorNetworkTitle", message: "errorNetworkMessage" },
  offline: { title: "errorOfflineTitle", message: "errorOfflineMessage" },
  unknown: { title: "errorUnknownTitle", message: "errorUnknownMessage" },
};

const SOURCE_LABEL: Record<ApiDomain, TranslationKey> = {
  artificialIndex: "artificialSource",
  decisionIndex: "decisionSource",
  openRouterRankings: "openRouterSource",
  openSourceModels: "openSourceDataSource",
  closedReleases: "releaseDataSources",
  news: "errorSourceNews",
  codingAgentRankings: "artificialSource",
  homeDashboard: "errorSourceHomeDashboard",
  cursorBench: "cursorBenchSource",
};

interface ErrorText {
  kind: ClientErrorKind;
  title: string;
  message: string;
  details: string[];
}

function classifyError(err: unknown): ClientErrorKind {
  if (err instanceof ApiClientError) return err.kind;
  const name = (err as { name?: unknown } | null | undefined)?.name;
  if (name === "TimeoutError") return "timeout";
  if (name === "AbortError") return "client-abort";
  if (navigator.onLine === false) return "offline";
  return "unknown";
}

function errorDetails(err: unknown, t: TFunction): string[] {
  if (!(err instanceof ApiClientError)) return [];
  const details: string[] = [];
  if (err.source !== undefined) details.push(t(SOURCE_LABEL[err.source]));
  if (err.status !== undefined) details.push(t("errorDetailStatus", { status: err.status }));
  if (err.upstreamStatus !== undefined) details.push(t("errorDetailUpstream", { status: err.upstreamStatus }));
  if (err.retryAfterS !== undefined) details.push(t("errorDetailRetryAfter", { seconds: err.retryAfterS }));
  if (err.kind !== "client-abort") details.push(t("errorDetailServer", { message: err.message }));
  return details;
}

function errorText(err: unknown, t: TFunction): ErrorText {
  const kind = classifyError(err);
  const copy = KIND_TEXT[kind];
  return { kind, title: t(copy.title), message: t(copy.message), details: errorDetails(err, t) };
}

export function errorTextOf(err: Error | null, t: TFunction): ErrorText | null {
  return err === null ? null : errorText(err, t);
}
