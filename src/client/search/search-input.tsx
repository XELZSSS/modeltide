import { useEffect, useRef, useState } from "react";
import { useTranslation } from "@/client/i18n";
import { useRouteSearchTerm } from "@/client/hooks/use-route-search-term";
import { navigate } from "@/client/router/navigation";
import { MIN_QUERY, useSearchAllRankings } from "./use-search";
import { errorTextOf } from "@/client/api/present/error-text";
import Combobox from "./combobox";
import SearchResultList from "./search-result-list";
import SearchStatus from "./search-status";
import { useCombobox } from "./use-combobox";

export default function SearchInput() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const { term: searchTerm, path: searchPath, setTerm } = useRouteSearchTerm();

  const { results, isPending, error, partial } = useSearchAllRankings(searchTerm, {
    defer: !isOpen,
    warm: isFocused,
  });

  const failure = errorTextOf(error, t);

  const combobox = useCombobox({
    initialValue: searchTerm,
    externalValue: searchTerm,
    minQuery: MIN_QUERY,
    itemCount: () => results.length,
    isOpen,
    isFocused,
    setOpen: setIsOpen,
    setFocused: setIsFocused,
    onSelect: (index) => {
      const result = results[index];
      if (result) navigate(result.link);
    },
  });

  const { listboxId, activeIndex, inputValue, debounced, onHover, onSelectIndex } = combobox;

  const typedOn = useRef(searchPath);
  useEffect(() => {
    typedOn.current = searchPath;
  }, [inputValue, searchPath]);

  useEffect(() => {
    if (debounced !== searchTerm) setTerm(debounced, typedOn.current);
  }, [debounced, searchTerm, setTerm]);

  const pending = isPending || inputValue !== searchTerm;

  return (
    <Combobox
      controller={combobox}
      status={pending ? undefined : t("searchResultsCount", { count: results.length })}
      renderStatus={
        <SearchStatus
          resultCount={results.length}
          pending={pending}
          failure={failure}
          partial={partial}
          padding="spacious"
        />
      }
    >
      <SearchResultList
        results={results}
        listboxId={listboxId}
        activeIndex={activeIndex}
        onHover={onHover}
        onSelect={onSelectIndex}
      />
    </Combobox>
  );
}
