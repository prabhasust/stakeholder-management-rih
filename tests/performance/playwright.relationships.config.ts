// `npm run test:perf:relationships` (F-025 T003, T090; NFR-001, NFR-PERF-02; WVR-PERF-01): the quick speed check of Home
// with its needs-attention row, the priority list, map, heat map, needs-attention list and one person page on the
// started system, simulated, Local pack. The global setup starts everything as `npm run start:local` does, the web app
// included. The 95% measure is not made here (WVR-PERF-01); a quick load within 3 seconds is. Results:
// test-results/relationship-performance.json.
import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
import { createLocalCertificate } from "../../scripts/create-local-certificate";

// The web app reads the local certificate when it starts, which is before the global setup runs.
createLocalCertificate();

export default defineConfig({
  testDir: ".",
  testMatch: "relationship-pages.perf.ts",
  globalSetup: "../e2e/global-setup.ts",
  workers: 1,
  // A quick load of six pages, one after another, plus the store-call part.
  timeout: 600_000,
  use: {
    // The web app's address for this run, set by global-setup.ts (free ports) before the test workers load this file.
    baseURL: process.env.SRIH_E2E_WEB_ORIGIN ?? "https://127.0.0.1:5173",
    ignoreHTTPSErrors: true,
    channel: process.env.SRIH_BROWSER_CHANNEL ?? (existsSync("/Applications/Google Chrome.app") ? "chrome" : undefined),
    viewport: { width: 1280, height: 900 },
  },
});
