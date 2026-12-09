// `npm run test:perf:framework` (F-013 T026; FR-039, NFR-PERF-02, NFR-PERF-03, NFR-PERF-10, NFR-PERF-11; TS-29): the
// proving list, record page and search on the started system. The global setup starts everything through
// `startSystem()` over the Local pack, as `npm run start:local` does, the web app included (its development server).
// Results: test-results/framework-performance.json.
import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
import { createLocalCertificate } from "../../scripts/create-local-certificate";

// The web app reads the local certificate when it starts, which is before the global setup runs.
createLocalCertificate();

export default defineConfig({
  testDir: ".",
  testMatch: "framework-pages.perf.ts",
  globalSetup: "../e2e/global-setup.ts",
  workers: 1,
  // 600 page loads and searches, one after another.
  timeout: 1_800_000,
  use: {
    // The web app's address for this run, set by global-setup.ts (free ports) before the test workers load this file.
    baseURL: process.env.SRIH_E2E_WEB_ORIGIN ?? "https://127.0.0.1:5173",
    ignoreHTTPSErrors: true,
    channel: process.env.SRIH_BROWSER_CHANNEL ?? (existsSync("/Applications/Google Chrome.app") ? "chrome" : undefined),
    viewport: { width: 1280, height: 900 },
  },
});
