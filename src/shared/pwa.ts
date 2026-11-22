export const FONT_FILES = ["/fonts/geist-mono-latin-wght-normal.woff2"] as const;

const ICON_FILES = [
  "/icons/app-icon.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/apple-touch-icon.png",
  "/icons/favicon-32.png",
] as const;

export const PRECACHE_URLS = ["/", "/manifest.webmanifest", ...FONT_FILES, ...ICON_FILES] as const;

export const FONT_LOAD_SPECS = ['400 1em "Geist Mono"', '500 1em "Geist Mono"', '600 1em "Geist Mono"'] as const;
