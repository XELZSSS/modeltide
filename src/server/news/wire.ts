export const FEED_CONTAINERS = ["rss", "channel", "feed"] as const;

export const FEED_ITEM_KEYS = ["item", "entry"] as const;

export const FEED_DATE_KEYS = ["pubDate", "published", "updated"] as const;

export const FEED_ELEMENTS = {
  link: "link",
  title: "title",
  href: "@_href",
  hrefText: "href",
  rel: "@_rel",
  text: "#text",
} as const;

export const FEED_TEXT_KEYS = ["#text", "text"] as const;

export const FEED_ALTERNATE_REL = "alternate";

export const FEED_OPAQUE_BODY_NODE = "*.content:encoded";
