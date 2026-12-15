import { describe, expect, it } from "vitest";
import { decodeEntities } from "./html-entities";
import { parseFeed as parseFeedResult } from "./rss-feed-parser";
import { capItems } from "./feed-cap";
import { parseRscPayload, parseRscPayloads } from "./rsc-parser";
import { findLongestData } from "./rsc-data";
import { findMarkerValue } from "./rsc-text";

describe("formats-parsers", () => {
  function formatsUnwrap<T>(res: { ok: true; data: T } | { ok: false; error: string }): T {
    if (!res.ok) throw new Error(res.error);
    return res.data;
  }

  function readFeed(xml: string, url = "https://x.example/feed") {
    return formatsUnwrap(parseFeedResult(xml, url));
  }

  const rss = (items: string) =>
    `<?xml version="1.0"?><rss version="2.0"><channel><title>T</title>${items}</channel></rss>`;
  const rssItem = (inner: string) => `<item>${inner}</item>`;
  const rssFeed = (...inners: string[]) => rss(inners.map(rssItem).join(""));
  const atom = (entries: string) =>
    `<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"><title>T</title>${entries}</feed>`;
  const atomEntry = (inner: string) => `<entry>${inner}</entry>`;

  describe("capItems", () => {
    const manyItems = (count: number) =>
      Array.from({ length: count }, (_, i) => `<item><title>t${i}</title></item>`).join("");

    it.each([
      ["keeps the first `keep` items and reuses the document's own tail", rss(manyItems(200)), "</channel></rss>"],
      [
        "caps a namespaced container with a comment and CRLF tail",
        `<rss:rss><rss:channel><title>T</title>${manyItems(200)}</rss:channel>\r\n<!--f--></rss:rss>`,
        "\r\n<!--f--></rss:rss>",
      ],
    ])("%s", (_label, xml, tail) => {
      const capped = capItems(xml, 120);
      expect(capped.split("</item>")).toHaveLength(121);
      expect(capped.endsWith(tail)).toBe(true);
    });

    it("does not count a closer carried inside a CDATA body", () => {
      const body = `<item><description><![CDATA[${manyItems(50)}]]></description></item>`;
      const capped = capItems(rss(body + manyItems(200)), 120);
      expect(capped).toContain("<title>t118</title>");
      expect(capped).not.toContain("<title>t119</title>");
      expect(capped.endsWith("</channel></rss>")).toBe(true);
    });
  });

  const oversizedLine = (inner: string) => `1:{"pad":"${"x".repeat(2 * 1024 * 1024 + 16)}",${inner}}\n`;

  describe("decodeEntities", () => {
    it.each([
      ["AT&amp;T", "AT&T"],
      ["&#x41;", "A"],
      ["&constructor;", "&constructor;"],
    ])("decodeEntities(%s) -> %s", (input, expected) => {
      expect(decodeEntities(input)).toBe(expected);
    });
  });

  describe("findMarkerValue", () => {
    const valueAt = (line: string, marker: string): number | null => findMarkerValue(line, `"${marker}"`);

    it.each([" ", "\u00a0"])("treats %j as the whitespace trimStart skips around the colon", (ws) => {
      expect(valueAt(`{"m"${ws}:[]}`, "m")).not.toBeNull();
      expect(valueAt(`{"m":${ws}[]}`, "m")).not.toBeNull();
    });

    it("rejects a character trimStart does not skip and a key that only mentions the marker", () => {
      expect(valueAt('{"m"\u00b7:[]}', "m")).toBeNull();
      expect(valueAt('{"x":["m"]}', "m")).toBeNull();
    });
  });

  describe("parseRscPayload", () => {
    const byInitialModels = (tree: unknown) =>
      (tree as { tree?: { initialModels?: { id: string }[] } })?.tree?.initialModels ?? null;

    it("resolves the marker from decimal, hex-prefixed and c: chunk flight lines", () => {
      expect(
        formatsUnwrap(
          parseRscPayload<{ id: string }>(
            '0:{"$a":1}\n1:{"tree":{"initialModels":[{"id":"x"}]}}\n',
            "initialModels",
            byInitialModels,
          ),
        ),
      ).toEqual([{ id: "x" }]);
      expect(
        formatsUnwrap(
          parseRscPayload<{ id: string }>(
            '0:{"$a":1}\n2E:{"tree":{"initialModels":[{"id":"u"}]}}\n',
            "initialModels",
            byInitialModels,
          ),
        ),
      ).toEqual([{ id: "u" }]);
      expect(
        formatsUnwrap(
          parseRscPayload<{ slug: string }>(
            '0:{"$a":1}\nc:["$","$L5",null,{"models":[{"slug":"gpt-6-1-sol"}]}]\n1:{"ignore":true}\n',
            "models",
            (tree) => findLongestData<{ slug: string }>(tree, "models"),
          ),
        ),
      ).toEqual([{ slug: "gpt-6-1-sol" }]);
    });
  });

  describe("parseRscPayloads", () => {
    const pick = (tree: unknown) => {
      const r = tree as Record<string, { v: number }[] | undefined>;
      return r.alpha ?? r.beta ?? null;
    };

    it("resolves each marker against its own line", () => {
      const body = '1:{"alpha":[{"v":1}]}\n2:{"beta":[{"v":2}]}\n';
      expect(formatsUnwrap(parseRscPayloads<{ v: number }>(body, ["alpha", "beta"], pick))).toEqual([
        [{ v: 1 }],
        [{ v: 2 }],
      ]);
    });

    it("resolves a marker behind a multi-MB sibling string via the balanced fallback", () => {
      const out = formatsUnwrap(
        parseRscPayload<{ v: number }>(oversizedLine('"alpha":[{"v":1}]'), "alpha", (tree) => {
          return (tree as { alpha?: { v: number }[] }).alpha ?? null;
        }),
      );
      expect(out).toEqual([{ v: 1 }]);
    });
  });

  describe("parseFeed", () => {
    it("extracts the alternate link when an Atom entry has multiple links", () => {
      const items = readFeed(
        atom(
          atomEntry(
            `<title>E1</title><link rel="self" href="https://x.example/self"/><link rel="alternate" type="text/html" href="https://x.example/post-1"/><id>e1</id><updated>2026-08-01T00:00:00Z</updated>`,
          ),
        ),
      );
      expect(items).toHaveLength(1);
      expect(items[0]?.link).toBe("https://x.example/post-1");
    });

    it("drops entries that expose no usable link", () => {
      const items = readFeed(
        rssFeed(`<title>Only Title</title>`, `<title>Keep</title><link>https://y.example/keep</link>`),
      );
      expect(items).toHaveLength(1);
      expect(items[0]?.title).toBe("Keep");
    });

    it("returns a failure result on garbage feeds instead of throwing", () => {
      const res = parseFeedResult("not xml at all <>>>", "https://y.example/feed");
      expect(res.ok).toBe(false);
      expect(res.ok ? "" : res.error).toMatch(/Unrecognized|Unparseable/);
    });

    it("decodes entities once, strips tags and truncates abusive titles", () => {
      const [linked] = readFeed(rssFeed(`<title>A</title><link>https://y.example/a?b=1&amp;c=2&amp;amp;d=3</link>`));
      expect(linked?.link).toBe("https://y.example/a?b=1&c=2&amp;d=3");

      const longTitle = `A${"x".repeat(500)}`;
      const [tagged] = readFeed(
        rssFeed(`<title><![CDATA[<p>${longTitle}</p>]]></title><link>https://y.example/a</link>`),
      );
      expect(tagged?.title.length).toBeLessThanOrEqual(300);

      const [entityTagged] = readFeed(
        rssFeed(`<title>&lt;script&gt;alert(1)&lt;/script&gt;Real News</title><link>https://y.example/a</link>`),
      );
      expect(entityTagged?.title).toBe("Real News");
    });
    it("caps a long feed at the per-feed item limit through the full parse path", () => {
      const items = Array.from({ length: 200 }, (_, i) =>
        rssItem(`<title>t${i}</title><link>https://y.example/${i}</link>`),
      ).join("");
      const parsed = readFeed(rss(items));
      expect(parsed).toHaveLength(30);
      expect(parsed[0]?.title).toBe("t0");
      expect(parsed[29]?.title).toBe("t29");
    });

    it("never surfaces content:encoded bodies in parsed items", () => {
      const marker = "ENCODED-BODY-MARKER-9182";
      const parsed = readFeed(
        rssFeed(
          `<title>One</title><link>https://y.example/one</link><description>short</description><content:encoded><![CDATA[${marker}]]></content:encoded>`,
        ),
      );
      expect(parsed).toHaveLength(1);
      expect(JSON.stringify(parsed)).not.toContain(marker);
    });
  });

  describe("feed guard", () => {
    it("does not expand entities and rejects documents that are not feeds", () => {
      expect(parseFeedResult(`<?xml?><!DOCTYPE foo [<!ENTITY x "y">]><rss/>`, "https://x").ok).toBe(false);
    });
  });
});
