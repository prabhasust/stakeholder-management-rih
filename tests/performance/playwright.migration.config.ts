// `npm run test:perf:migration` (F-033 T100; TS-41; NFR-004, NFR-PERF-10): the Migration review and session pages on the started system,
// simulated, Local pack. Under waiver WVR-PERF-01 only quick speed checks run here (a few loads); the 95th percentile over many loads
// is the end-to-end pass's. The store-call and connector-request budgets are counted by tests/system/migration-call-counts.test.ts,
// which the same npm script runs after this config. The global setup starts everything as `npm run start:local` does, the web app
// included. Results: test-results/migration-performance.json.
import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
import { createLocalCertificate } from "../../scripts/create-local-certificate";

// The web app reads the local certificate when it starts, which is before the global setup runs.
createLocalCertificate();

export default defineConfig({
  testDir: ".",
  testMatch: "migration.perf.ts",
  globalSetup: "../e2e/global-setup.ts",
  workers: 1,
  // A few loads one after another.
  timeout: 300_000,
  use: {
    // The web app's address for this run, set by global-setup.ts (free ports) before the test workers load this file.
    baseURL: process.env.SRIH_E2E_WEB_ORIGIN ?? "https://127.0.0.1:5173",
    ignoreHTTPSErrors: true,
    channel: process.env.SRIH_BROWSER_CHANNEL ?? (existsSync("/Applications/Google Chrome.app") ? "chrome" : undefined),
    viewport: { width: 1280, height: 900 },
  },
});
