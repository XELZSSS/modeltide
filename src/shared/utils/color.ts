import { fnv1aHashUint32 } from "./hash";

function parseHexChannels(value: string): [number, number, number] | null {
  const hex = value.startsWith("#") ? value.slice(1) : value;
  const full = hex.length === 3 ? hex.replace(/./g, (c) => c + c) : hex;
  if (!/^[0-9a-f]{6}$/i.test(full)) return null;
  const int = Number.parseInt(full, 16);
  return [(int >> 16) & 255, (int >> 8) & 255, int & 255];
}

export function hexToRgba(hex: string, alpha: number): string {
  const trimmed = hex.trim();
  if (!trimmed) return `rgba(136, 136, 136, ${alpha})`;
  const channels = parseHexChannels(trimmed);
  if (!channels) {
    const pct = Math.round(alpha * 100);
    return `color-mix(in srgb, ${trimmed} ${pct}%, transparent)`;
  }
  const [r, g, b] = channels;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const PROVIDER_TARGET_LUMINANCE = 0.2;
const PROVIDER_SATURATION_MIN = 0.35;
const PROVIDER_SATURATION_MAX = 0.65;
const PROVIDER_SATURATION_FALLBACK = 0.55;
const GOLDEN_ANGLE = 137.508;

function srgbToLinear(channel: number): number {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminanceOf([r, g, b]: readonly [number, number, number]): number {
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

function parseRgb(color: string): [number, number, number] | null {
  const value = color.trim().toLowerCase();
  if (value === "black") return [0, 0, 0];
  if (value === "white") return [255, 255, 255];
  return parseHexChannels(value);
}

function hueOf([r, g, b]: readonly [number, number, number]): number | null {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  if (delta === 0) return null;
  let sector: number;
  if (max === r) sector = ((g - b) / delta) % 6;
  else if (max === g) sector = (b - r) / delta + 2;
  else sector = (r - g) / delta + 4;
  const degrees = sector * 60;
  return degrees < 0 ? degrees + 360 : degrees;
}

function saturationOf([r, g, b]: readonly [number, number, number]): number {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  if (delta === 0) return 0;
  const lightness = (max + min) / 2;
  return Math.min(1, delta / (1 - Math.abs(2 * lightness - 1)));
}

function sextantToRgb(h: number, chroma: number, x: number): [number, number, number] {
  switch (Math.floor(h)) {
    case 0:
      return [chroma, x, 0];
    case 1:
      return [x, chroma, 0];
    case 2:
      return [0, chroma, x];
    case 3:
      return [0, x, chroma];
    case 4:
      return [x, 0, chroma];
    default:
      return [chroma, 0, x];
  }
}

function hslToRgb(hue: number, saturation: number, lightness: number): [number, number, number] {
  const h = (((hue % 360) + 360) % 360) / 60;
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const x = chroma * (1 - Math.abs((h % 2) - 1));
  const [r, g, b] = sextantToRgb(h, chroma, x);
  const m = lightness - chroma / 2;
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

function midToneAt(hue: number, saturation: number): string {
  let low = 0.15;
  let high = 0.8;
  for (let i = 0; i < 12; i++) {
    const mid = (low + high) / 2;
    if (luminanceOf(hslToRgb(hue, saturation, mid)) > PROVIDER_TARGET_LUMINANCE) high = mid;
    else low = mid;
  }
  return `hsl(${Math.round(hue)}, ${Math.round(saturation * 100)}%, ${Math.round(low * 100)}%)`;
}

function hueFromSeed(seed: string): number {
  return fnv1aHashUint32(seed) % 360;
}

export function providerDotColor(brand: string | null | undefined, seed: string, used: Set<string>): string {
  const rgb = brand ? parseRgb(brand) : null;
  const brandHue = rgb ? hueOf(rgb) : null;
  let hue = brandHue ?? hueFromSeed(seed);
  const saturation =
    rgb && brandHue !== null
      ? Math.min(PROVIDER_SATURATION_MAX, Math.max(PROVIDER_SATURATION_MIN, saturationOf(rgb)))
      : PROVIDER_SATURATION_FALLBACK;
  for (let i = 0; i < 36; i++) {
    const candidate = midToneAt(hue, saturation);
    if (!used.has(candidate)) {
      used.add(candidate);
      return candidate;
    }
    hue = (hue + GOLDEN_ANGLE) % 360;
  }
  return midToneAt(hue, saturation);
}
