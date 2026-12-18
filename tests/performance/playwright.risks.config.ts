// `npm run test:perf:risks` (F-023 T004; TS-29; NFR-001, NFR-PERF-02): the risk register, matrix and risk page on the
// started system, simulated, Local pack. The global setup starts everything as `npm run start:local` does. Only quick
// loads and the store-call budgets run here; the 95% measure over many loads belongs to the end-to-end performance
// pass (WVR-PERF-01, DEC-F023-13). Results: test-results/risk-performance.json.
import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
import { createLocalCertificate } from "../../scripts/create-local-certificate";

// The web app reads the local certificate when it starts, which is before the global setup runs.
createLocalCertificate();

export default defineConfig({
  testDir: ".",
  testMatch: "risk-pages.perf.ts",
  globalSetup: "../e2e/global-setup.ts",
  workers: 1,
  timeout: 300_000,
  use: {
    // The web app's address for this run, set by global-setup.ts (free ports) before the test workers load this file.
    baseURL: process.env.SRIH_E2E_WEB_ORIGIN ?? "https://127.0.0.1:5173",
    ignoreHTTPSErrors: true,
    channel: process.env.SRIH_BROWSER_CHANNEL ?? (existsSync("/Applications/Google Chrome.app") ? "chrome" : undefined),
    viewport: { width: 1280, height: 900 },
  },
});
