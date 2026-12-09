import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { CLIENT_OUT_DIR_NAME } from "./build/constants.ts";
import { chunkBudget } from "./build/chunk-budget.ts";
import { consistencyGuard } from "./build/consistency-guard.ts";
import { firstPaint } from "./build/first-paint.ts";
import { localApi } from "./build/local-api.ts";
import { motionGuard } from "./build/motion-guard.ts";
import { serviceWorkerVersion } from "./build/sw-version.ts";
import { srcAlias } from "./vite.shared.ts";

export default defineConfig({
  plugins: [
    consistencyGuard(),
    firstPaint(),
    motionGuard(),
    react(),
    tailwindcss(),
    localApi(),
    serviceWorkerVersion(),
    chunkBudget(),
  ],
  resolve: {
    alias: srcAlias,
  },
  build: {
    outDir: CLIENT_OUT_DIR_NAME,
    rollupOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: "react-router", test: /node_modules[\\/]react-router/ },
            { name: "react-vendor", test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            {
              name: "ui-shared",
              test: /src[\\/]client[\\/]components[\\/](ui|layout|feedback|navigation)[\\/]/,
            },
            { name: "shared-utils", test: /src[\\/]shared[\\/](utils|config)[\\/]/ },
          ],
        },
      },
    },
  },
  server: { cors: false, host: "127.0.0.1" },
});
