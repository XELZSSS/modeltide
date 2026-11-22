import { FEED_ITEM_KEYS } from "@/server/news/wire";

export const MAX_ITEMS_SCAN_FACTOR = 4;

const ITEM_CLOSERS = FEED_ITEM_KEYS.map((key) => `</${key}>`);
const COMMENT_OPEN = "<!--";
const COMMENT_CLOSE = "-->";
const CDATA_OPEN = "<![CDATA[";
const CDATA_CLOSE = "]]>";
function skipOpaque(xml: string, i: number): number {
  if (xml.startsWith(COMMENT_OPEN, i)) {
    const end = xml.indexOf(COMMENT_CLOSE, i + COMMENT_OPEN.length);
    return end < 0 ? xml.length : end + COMMENT_CLOSE.length;
  }
  if (xml.startsWith(CDATA_OPEN, i)) {
    const end = xml.indexOf(CDATA_CLOSE, i + CDATA_OPEN.length);
    return end < 0 ? xml.length : end + CDATA_CLOSE.length;
  }
  return i;
}

function feedTail(xml: string, closer: string): string | undefined {
  let last = -1;
  let i = 0;
  while (i < xml.length) {
    const after = skipOpaque(xml, i);
    if (after !== i) {
      i = after;
      continue;
    }
    if (xml.startsWith(closer, i)) {
      last = i + closer.length;
      i += closer.length;
      continue;
    }
    i += 1;
  }
  if (last < 0) return undefined;
  const tail = xml.slice(last);
  return tail.trim() === "" ? undefined : tail;
}

export function capItems(xml: string, keep: number): string {
  for (const closer of ITEM_CLOSERS) {
    let cut = -1;
    let seen = 0;
    let i = 0;
    while (i < xml.length && seen < keep) {
      const after = skipOpaque(xml, i);
      if (after !== i) {
        i = after;
        continue;
      }
      if (xml.startsWith(closer, i)) {
        seen += 1;
        i += closer.length;
        cut = i;
        continue;
      }
      i += 1;
    }
    if (seen < keep || cut < 0 || cut >= xml.length) continue;
    const tail = feedTail(xml, closer);
    if (tail === undefined) continue;
    return xml.slice(0, cut) + tail;
  }
  return xml;
}
