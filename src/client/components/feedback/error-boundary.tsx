import { Component, Suspense, type ReactNode } from "react";
import { TriangleAlert } from "@/client/components/ui/icons";
import type { TFunction } from "@/shared/i18n";
import { useTranslation } from "@/client/i18n";
import EmptyState from "@/client/components/feedback/empty-state";
import Button from "@/client/components/ui/button";
import { reportClientError } from "@/client/monitoring";
import PageContainer from "@/client/components/layout/page-container";
import { errorTextOf } from "@/client/api/present/error-text";

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onReset?: () => void;
}

interface BoundaryProps extends ErrorBoundaryProps {
  t: TFunction;
}

interface BoundaryState {
  error: Error | null;
  attempt: number;
  online: boolean;
}

class Boundary extends Component<BoundaryProps, BoundaryState> {
  override state: BoundaryState = { error: null, attempt: 0, online: navigator.onLine !== false };

  static getDerivedStateFromError(error: unknown): Pick<BoundaryState, "error"> {
    return { error: error instanceof Error ? error : new Error(String(error)) };
  }

  override componentDidMount(): void {
    window.addEventListener("online", this.syncOnline);
    window.addEventListener("offline", this.syncOnline);
  }

  override componentDidCatch(error: unknown): void {
    reportClientError("ErrorBoundary", error);
  }

  override componentWillUnmount(): void {
    window.removeEventListener("online", this.syncOnline);
    window.removeEventListener("offline", this.syncOnline);
  }

  private syncOnline = (): void => {
    this.setState({ online: navigator.onLine !== false });
  };

  private retry = (): void => {
    if (navigator.onLine === false) return;
    this.setState((state) => ({ error: null, attempt: state.attempt + 1 }));
    this.props.onReset?.();
  };

  override render(): ReactNode {
    const { t, fallback, children } = this.props;
    const { error, attempt, online } = this.state;
    const failure = errorTextOf(error, t);

    if (failure) {
      return (
        <PageContainer className="flex flex-col items-center gap-3">
          <EmptyState
            variant="error"
            icon={TriangleAlert}
            title={failure.title}
            message={failure.message}
            details={failure.details}
          />
          {!online && <output className="ui-caption">{t("offlineRetry")}</output>}
          <Button variant="outline" size="sm" disabled={!online} onClick={this.retry}>
            {t("errorBoundaryRetry")}
          </Button>
        </PageContainer>
      );
    }

    return (
      <Suspense key={attempt} fallback={fallback ?? null}>
        {children}
      </Suspense>
    );
  }
}

export default function ErrorBoundary({ children, fallback, onReset }: ErrorBoundaryProps) {
  const { t } = useTranslation();
  return (
    <Boundary t={t} fallback={fallback} onReset={onReset}>
      {children}
    </Boundary>
  );
}
