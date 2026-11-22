import { Suspense, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import ErrorBoundary from "@/client/components/feedback/error-boundary";
import DelayedDots from "@/client/components/feedback/delayed-dots";

const LOADING = (
  <div className="flex min-h-[50vh] items-center justify-center">
    <DelayedDots />
  </div>
);

export default function SuspenseQuery({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const reset = (): void => {
    void queryClient.resetQueries({ predicate: (query) => query.state.status === "error" });
  };
  return (
    <ErrorBoundary onReset={reset} fallback={LOADING}>
      <Suspense fallback={LOADING}>{children}</Suspense>
    </ErrorBoundary>
  );
}
