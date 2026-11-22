import { errMsg } from "@/server/api/errors";
import type { Logger } from "@/server/api/logger";
import { fnv1aHashUint32 } from "@/server/util/hash";
import { isFiniteNumber } from "@/shared/utils/number";

interface StoredEnvelope<T> {
  d: T;
  e: number;
  t: number;
  f: number;
}

export interface DecodedEnvelope<T> {
  env: StoredEnvelope<T>;
  body: string;
  bytes: number;
}

interface KvEntryMetadata {
  e: number;
  t: number;
  f: number;
}

function parseKvMetadata(metadata: unknown): KvEntryMetadata | undefined {
  if (typeof metadata !== "object" || metadata === null) return undefined;
  const { e, t, f } = metadata as { e?: unknown; t?: unknown; f?: unknown };
  if (!isFiniteNumber(e) || !isFiniteNumber(t) || !isFiniteNumber(f)) return undefined;
  return { e, t, f };
}

export function decodeStored<T>(
  body: string,
  metadata: unknown,
  k: string,
  log: Logger,
): DecodedEnvelope<T> | undefined {
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch (err) {
    log("warn", `[cache] KV entry decode failed for ${k}: ${errMsg(err)}`);
    return undefined;
  }
  const meta = parseKvMetadata(metadata);
  if (meta === undefined) {
    log("warn", `[cache] KV entry has no usable expiry metadata for ${k}`);
    return undefined;
  }
  return { env: { d: parsed as T, e: meta.e, t: meta.t, f: meta.f }, body, bytes: body.length };
}

export function jitteredTtl(vk: string, ttl: number): number {
  const base = Number.isFinite(ttl) && ttl > 0 ? ttl : 60_000;
  const factor = 0.9 + (fnv1aHashUint32(vk) % 201) / 1000;
  if (base < 60_000) return Math.max(1000, Math.round(base * factor));
  return Math.max(60_000, Math.round(base * factor));
}
