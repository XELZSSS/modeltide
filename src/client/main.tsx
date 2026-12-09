import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "react-router";
import { router } from "./router";
import { queryClient } from "./api/query/client";
import { initBootstrap } from "./bootstrap";
import { installClientErrorReporting } from "./monitoring";
import { loadDictionary } from "./i18n";
import { useSettingsStore } from "./stores/settings-store";
import "@/styles/globals.css";

installClientErrorReporting();

const root = document.getElementById("root");
if (!root) throw new Error("missing #root element");
const rootEl: HTMLElement = root;

function start(): void {
  createRoot(rootEl).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </StrictMode>,
  );
  initBootstrap();
}

// Gate first paint on the active dictionary chunk; on failure render anyway and let useTranslation retry.
void loadDictionary(useSettingsStore.getState().lang).then(start, start);
