// `npm run test:perf:commitments` (F-021 T003, T083; TS-36; NFR-001, NFR-PERF-01, NFR-PERF-02, NFR-PERF-03): the commitment
// list, board and page on the started system, simulated, Local pack. Under waiver WVR-PERF-01 only quick speed checks run
// here (a few loads and a few searches); the 95th percentile measures move to the one end-to-end pass (T107 writes that
// hand-off). The global setup starts everything as `npm run start:local` does, the web app included. The store-call
// budgets start a second system of their own in the test process (`startSystem()`), so the records mock's request log can
// be read. Results: test-results/commitment-performance.json.
import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
import { createLocalCertificate } from "../../scripts/create-local-certificate";

// The web app reads the local certificate when it starts, which is before the global setup runs.
createLocalCertificate();

export default defineConfig({
  testDir: ".",
  testMatch: "commitment-pages.perf.ts",
  globalSetup: "../e2e/global-setup.ts",
  workers: 1,
  // A few loads and searches one after another, plus the store-call part.
  timeout: 600_000,
  use: {
    // The web app's address for this run, set by global-setup.ts (free ports) before the test workers load this file.
    baseURL: process.env.SRIH_E2E_WEB_ORIGIN ?? "https://127.0.0.1:5173",
    ignoreHTTPSErrors: true,
    channel: process.env.SRIH_BROWSER_CHANNEL ?? (existsSync("/Applications/Google Chrome.app") ? "chrome" : undefined),
    viewport: { width: 1280, height: 900 },
  },
});
