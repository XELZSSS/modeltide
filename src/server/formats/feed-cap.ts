import { FEED_ITEM_KEYS } from "@/server/news/wire";

export const MAX_ITEMS_SCAN_FACTOR = 4;

const ITEM_CLOSERS = FEED_ITEM_KEYS.map((key) => `</${key}>`);
const COMMENT_OPEN = "<!--";
const COMMENT_CLOSE = "-->";
const CDATA_OPEN = "<![CDATA[";
const CDATA_CLOSE = "]]>";
const OPEN = "<";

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

function cutAfter(xml: string, closer: string, keep: number): number {
  let seen = 0;
  let cut = -1;
  let i = xml.indexOf(OPEN);
  while (i !== -1 && seen < keep) {
    const after = skipOpaque(xml, i);
    if (after !== i) {
      i = xml.indexOf(OPEN, after);
      continue;
    }
    if (xml.startsWith(closer, i)) {
      seen += 1;
      cut = i + closer.length;
    }
    i = xml.indexOf(OPEN, i + 1);
  }
  return seen < keep ? -1 : cut;
}

function lastCloserEnd(xml: string, closer: string, from: number): number {
  let last = -1;
  let i = xml.indexOf(OPEN, from);
  while (i !== -1) {
    const after = skipOpaque(xml, i);
    if (after !== i) {
      i = xml.indexOf(OPEN, after);
      continue;
    }
    if (xml.startsWith(closer, i)) last = i + closer.length;
    i = xml.indexOf(OPEN, i + 1);
  }
  return last;
}

export function capItems(xml: string, keep: number): string {
  for (const closer of ITEM_CLOSERS) {
    const cut = cutAfter(xml, closer, keep);
    if (cut < 0 || cut >= xml.length) continue;
    const tailStart = lastCloserEnd(xml, closer, cut);
    if (tailStart < 0) continue;
    const tail = xml.slice(tailStart);
    if (tail.trim() === "") continue;
    return xml.slice(0, cut) + tail;
  }
  return xml;
}
