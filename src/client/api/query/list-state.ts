import { unwrapListPartial } from "../decode/payload";
import { malformedPayload } from "../transport/error";

export interface ListState<T> {
  readonly items: T[];
  readonly partial: boolean;
  readonly malformed: boolean;
  readonly pending: boolean;
  readonly error: Error | null;
}

export interface ListQueryLike {
  data: unknown;
  isPending: boolean;
  isError: boolean;
  error: Error | null;
}

export function listStateOf<T>(query: ListQueryLike, label: string, enabled = true): ListState<T> {
  const decoded = unwrapListPartial<T>(query.data, label);
  const empty = decoded.data.length === 0;
  const pending = enabled && empty && !decoded.malformed && query.isPending;
  const failed = enabled && empty && (query.isError || (decoded.malformed && !query.isPending));
  return {
    items: decoded.data,
    partial: decoded.partial,
    malformed: decoded.malformed,
    pending,
    error: failed ? (query.error ?? malformedPayload(`Malformed ${label} payload`)) : null,
  };
}

export function settledListStateOf<T>(data: unknown, label: string): ListState<T> {
  const decoded = unwrapListPartial<T>(data, label);
  return {
    items: decoded.data,
    partial: decoded.partial,
    malformed: decoded.malformed,
    pending: false,
    error: decoded.malformed ? malformedPayload(`Malformed ${label} payload`) : null,
  };
}
