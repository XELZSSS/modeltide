import { router } from "./router";
import { initCompareStorageSync, initCostStorageSync, initSettingsStorageSync } from "./stores";
import { registerServiceWorker, unregisterStaleServiceWorker } from "./pwa-client";
import { FONT_LOAD_SPECS } from "@/shared/pwa";
import { preloadChunk } from "./router/lazy-view";
import { loadMobileMoreSheet, loadSettingsSheet } from "./shell/sheet-loaders";

const IDLE_TIMEOUT_MS = 2000;

function loadFonts(): void {
  for (const spec of FONT_LOAD_SPECS) void document.fonts.load(spec);
}

function boot(): void {
  registerServiceWorker();
  unregisterStaleServiceWorker();
  if (router.resolve(window.location.pathname).name === "home") void import("./charts/register");
  preloadChunk(loadSettingsSheet);
  preloadChunk(loadMobileMoreSheet);
  loadFonts();
}

function bootWhenLoaded(): void {
  if (document.readyState === "complete") boot();
  else window.addEventListener("load", boot, { once: true });
}

export function whenIdle(work: () => void): void {
  if (typeof requestIdleCallback === "function") requestIdleCallback(work, { timeout: IDLE_TIMEOUT_MS });
  else work();
}

export function initBootstrap(): void {
  initSettingsStorageSync();
  initCompareStorageSync();
  initCostStorageSync();

  whenIdle(bootWhenLoaded);
}
