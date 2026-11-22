import SearchResultRow from "./search-result-row";
import type { SearchResult } from "./types";

interface SearchResultListProps {
  results: readonly SearchResult[];
  listboxId: string;
  activeIndex: number;
  onHover: (index: number) => void;
  onSelect: (index: number) => void;
}

export default function SearchResultList({
  results,
  listboxId,
  activeIndex,
  onHover,
  onSelect,
}: SearchResultListProps) {
  return results.map((result, index) => (
    <SearchResultRow
      key={`${result.source}-${result.id}`}
      result={result}
      active={activeIndex === index}
      optionId={`${listboxId}-option-${index}`}
      onHover={() => onHover(index)}
      onSelect={() => onSelect(index)}
    />
  ));
}
