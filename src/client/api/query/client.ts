import { QueryClient } from "@tanstack/react-query";
import { ApiClientError, isAbortError } from "../transport/error";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (count, err) => {
        if (isAbortError(err)) return false;
        if (err instanceof ApiClientError) {
          if (err.kind === "rate-limited" || err.retryAfterS !== undefined) return false;
          const { status } = err;
          if (status !== undefined && status >= 400 && status < 500 && status !== 429 && status !== 408) return false;
        }
        return count < 2;
      },
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 5000),
      refetchOnWindowFocus: true,
    },
  },
});
