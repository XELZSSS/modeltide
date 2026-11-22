import { useMemo, useState } from "react";
import { dedupeBy } from "@/shared/utils";

export const DEFAULT_PAGE_SIZE = 20;
export const MOBILE_PAGE_SIZE = 10;

interface PagedData<T> {
  dedupedData: T[];
  page: number;
  totalPages: number;
  pagedData: T[];
}

function safeSizeOf(pageSize: number): number {
  return Number.isFinite(pageSize) && pageSize > 0 ? Math.floor(pageSize) : DEFAULT_PAGE_SIZE;
}

function sliceOf<T>(dedupedData: T[], size: number, page: number): PagedData<T> {
  const totalPages = Math.ceil(dedupedData.length / size);
  const currentPage = Math.min(Math.max(1, page), Math.max(1, totalPages));
  const pagedData =
    dedupedData.length > size ? dedupedData.slice((currentPage - 1) * size, currentPage * size) : dedupedData;
  return { dedupedData, page: currentPage, totalPages, pagedData };
}

export function paginate<T>(data: T[], getRowId: (row: T) => string, pageSize: number, page: number): PagedData<T> {
  return sliceOf(dedupeBy(data, getRowId), safeSizeOf(pageSize), page);
}

interface PageState {
  page: number;
  resetKey: string | number | undefined;
  size: number;
}

export function usePagedData<T>(
  data: T[],
  getRowId: (row: T) => string,
  pageSize: number = DEFAULT_PAGE_SIZE,
  resetKey?: string | number,
): PagedData<T> & { goToPage: (page: number) => void } {
  const size = safeSizeOf(pageSize);
  const [state, setState] = useState<PageState>(() => ({ page: 1, resetKey, size }));
  const stale = state.resetKey !== resetKey || state.size !== size;
  const requested = stale ? 1 : state.page;
  const dedupedData = useMemo(() => dedupeBy(data, getRowId), [data, getRowId]);
  const paged = useMemo(() => sliceOf(dedupedData, size, requested), [dedupedData, size, requested]);
  const goToPage = (next: number): void =>
    setState({ page: Math.max(1, Math.min(next, Math.max(1, paged.totalPages))), resetKey, size });
  return { ...paged, goToPage };
}
