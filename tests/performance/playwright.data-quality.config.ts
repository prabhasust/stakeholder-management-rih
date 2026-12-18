// `npm run test:perf:data-quality` (F-031 T003; TS-43; NFR-002, NFR-PERF-02): the Data quality summary, one list page
// and the weekly digest on the started system, simulated, Local pack. The global setup starts everything as
// `npm run start:local` does, the web app included. Results: test-results/data-quality-performance.json.
import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
import { createLocalCertificate } from "../../scripts/create-local-certificate";

// The web app reads the local certificate when it starts, which is before the global setup runs.
createLocalCertificate();

export default defineConfig({
  testDir: ".",
  testMatch: "data-quality-pages.perf.ts",
  globalSetup: "../e2e/global-setup.ts",
  workers: 1,
  // Quick speed checks only (WVR-PERF-01): repeated loads of each page, one after another.
  timeout: 1_200_000,
  use: {
    // The web app's address for this run, set by global-setup.ts (free ports) before the test workers load this file.
    baseURL: process.env.SRIH_E2E_WEB_ORIGIN ?? "https://127.0.0.1:5173",
    ignoreHTTPSErrors: true,
    channel: process.env.SRIH_BROWSER_CHANNEL ?? (existsSync("/Applications/Google Chrome.app") ? "chrome" : undefined),
    viewport: { width: 1280, height: 900 },
  },
});
