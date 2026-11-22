import type { ComponentType } from "react";
import { useParams } from "react-router";
import { SOURCES } from "@/client/nav/sources";
import type { ModelSource } from "@/shared/types";
import { MAX_MODEL_ID_CHARS } from "@/shared/config/api";
import NotFound from "@/client/components/feedback/not-found";
import { useSoftNotFound } from "@/client/router/document-meta";
import SuspenseQuery from "@/client/router/suspense-query";
import OpenSourceDetail from "./open-source-detail";
import HallucinationDetail from "./hallucination-detail";
import AaDetailView from "./aa-detail-view";
import OrDetailView from "./or-detail-view";
import DecisionDetail from "./decision-detail";

const DETAIL_VIEWS: Record<ModelSource, ComponentType<{ decodedId: string }>> = {
  aa: AaDetailView,
  or: OrDetailView,
  os: OpenSourceDetail,
  hall: HallucinationDetail,
  decision: DecisionDetail,
};

function isModelSource(value: string): value is ModelSource {
  return Object.hasOwn(SOURCES, value);
}

export default function ModelView() {
  const params = useParams();
  const rawId = params["*"] ?? "";

  const sourceValue = rawId.split("/")[0] ?? "";
  const source = isModelSource(sourceValue) ? sourceValue : null;

  const at = rawId.indexOf("/");
  const rawDecoded = at < 0 ? "" : rawId.slice(at + 1);
  const decodedId = rawDecoded.length > MAX_MODEL_ID_CHARS ? "" : rawDecoded;

  const missing = !source || !decodedId;
  const DetailView = source === null ? null : DETAIL_VIEWS[source];
  useSoftNotFound(missing);

  return (
    <SuspenseQuery>
      {missing || DetailView === null ? (
        <NotFound headingKey="modelNotFoundTitle" bodyKey="modelNotFound" code={null} />
      ) : (
        <DetailView key={decodedId} decodedId={decodedId} />
      )}
    </SuspenseQuery>
  );
}
