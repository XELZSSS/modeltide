import { LruCache } from "@/client/utils/lru";

const ETAG_STORE_MAX = 96;
const etagByUrl = new LruCache<string, string>(ETAG_STORE_MAX);

export function etagFor(url: string): string | undefined {
  return etagByUrl.get(url);
}

export function rememberEtag(url: string, etag: string | null): void {
  if (etag === null) return;
  etagByUrl.set(url, etag);
}
