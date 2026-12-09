import { useCallback, useEffect, useRef } from "react";
import { useSearchStore } from "@/client/stores/search-store";
import { usePathname } from "@/client/router/navigation";

export function useRouteSearchTerm(): {
  term: string;
  path: string;
  setTerm: (term: string, at?: string) => void;
} {
  const path = usePathname();
  const terms = useSearchStore((state) => state.terms);
  const pathRef = useRef(path);

  useEffect(() => {
    pathRef.current = path;
  }, [path]);

  const setTerm = useCallback((term: string, at: string = pathRef.current) => {
    useSearchStore.getState().setTerm(at, term);
  }, []);

  return { term: terms[path] ?? "", path, setTerm };
}
