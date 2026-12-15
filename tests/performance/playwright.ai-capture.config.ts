// `npm run test:perf:ai-capture` (F-020 T070; TS T-PERF-01; NFR-003, NFR-PERF-02): the capture review on the started system,
// simulated mode, Local pack, with the assistant mock slow. The global setup starts everything as `npm run start:local` does.
// A quick check only (WVR-PERF-01): 20 openings and one planted-delay case. Figures: test-results/ai-capture-performance.json.
import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
import { createLocalCertificate } from "../../scripts/create-local-certificate";

// The web app reads the local certificate when it starts, which is before the global setup runs.
createLocalCertificate();

export default defineConfig({
  testDir: ".",
  testMatch: "ai-capture-review.perf.ts",
  globalSetup: "../e2e/global-setup.ts",
  workers: 1,
  timeout: 180_000,
  use: {
    // The web app's address for this run, set by global-setup.ts (free ports) before the test workers load this file.
    baseURL: process.env.SRIH_E2E_WEB_ORIGIN ?? "https://127.0.0.1:5173",
    ignoreHTTPSErrors: true,
    channel: process.env.SRIH_BROWSER_CHANNEL ?? (existsSync("/Applications/Google Chrome.app") ? "chrome" : undefined),
    viewport: { width: 1440, height: 900 },
  },
});
