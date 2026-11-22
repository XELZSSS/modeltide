import { useEffect } from "react";
import { Outlet, useLocation } from "react-router";
import AppShell from "./shell/app-shell";
import SuspenseQuery from "./router/suspense-query";
import { syncDocumentMeta, useDocumentMeta } from "./router/document-meta";
import { useTranslation } from "./i18n";

export default function App() {
  const { lang, t } = useTranslation();
  const { pathname } = useLocation();

  useDocumentMeta();

  useEffect(() => {
    syncDocumentMeta(lang, t);
  }, [lang, t]);

  return (
    <AppShell>
      <SuspenseQuery key={pathname}>
        <div className="ui-anim-swap">
          <Outlet />
        </div>
      </SuspenseQuery>
    </AppShell>
  );
}
