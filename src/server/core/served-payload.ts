import type { SourcePayload } from "@/shared/types";

export interface ServedPayload<T> {
  readonly payload: SourcePayload<T>;
  readonly body?: string;
  readonly producedAt?: number;
}

export function served<T>(payload: SourcePayload<T>, opts?: { body?: string; producedAt?: number }): ServedPayload<T> {
  return {
    payload,
    ...(opts?.body === undefined ? {} : { body: opts.body }),
    ...(opts?.producedAt === undefined ? {} : { producedAt: opts.producedAt }),
  };
}

export function degraded<T>(payload: SourcePayload<T>, producedAt: number | undefined): ServedPayload<T> {
  return served({ ...payload, partial: true }, { producedAt });
}
