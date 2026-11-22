import type { ReactNode } from "react";
import { useMalformedGuard } from "@/client/hooks/use-malformed-guard";
import PartialNotice from "@/client/components/feedback/partial-notice";
import EmptyState from "@/client/components/feedback/empty-state";
import { useTranslation } from "@/client/i18n";
import type { ApiDomain } from "@/shared/config/api";

interface TabState {
  items: readonly unknown[];
  partial: boolean;
  malformed: boolean;
}

export default function TabStateShell({
  state,
  domain,
  children,
}: {
  state: TabState;
  domain: ApiDomain;
  children?: ReactNode;
}) {
  useMalformedGuard(state.malformed, domain);
  const { t } = useTranslation();
  return (
    <>
      {state.partial && <PartialNotice />}
      {state.items.length === 0 ? (
        <EmptyState
          variant="plain"
          className="min-h-[50vh]"
          message={t(domain === "artificialIndex" ? "noRankingsData" : "noData")}
        />
      ) : (
        children
      )}
    </>
  );
}
