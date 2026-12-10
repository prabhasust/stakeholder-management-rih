// `npm run test:perf:documents` (F-024 T004, T054; TS-30; NFR-001, NFR-PERF-02): the Documents tab and the document page on
// the started system, simulated, Local pack. Under waiver WVR-PERF-01 (DEC-F024-11) only quick speed checks run here (a few
// loads); the 95th percentile measures move to the one end-to-end pass. The global setup starts everything as
// `npm run start:local` does, the web app included. Results: test-results/document-performance.json.
import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
import { createLocalCertificate } from "../../scripts/create-local-certificate";

// The web app reads the local certificate when it starts, which is before the global setup runs.
createLocalCertificate();

export default defineConfig({
  testDir: ".",
  testMatch: "document-pages.perf.ts",
  globalSetup: "../e2e/global-setup.ts",
  workers: 1,
  // A few loads one after another.
  timeout: 600_000,
  use: {
    // The web app's address for this run, set by global-setup.ts (free ports) before the test workers load this file.
    baseURL: process.env.SRIH_E2E_WEB_ORIGIN ?? "https://127.0.0.1:5173",
    ignoreHTTPSErrors: true,
    channel: process.env.SRIH_BROWSER_CHANNEL ?? (existsSync("/Applications/Google Chrome.app") ? "chrome" : undefined),
    viewport: { width: 1280, height: 900 },
  },
});
