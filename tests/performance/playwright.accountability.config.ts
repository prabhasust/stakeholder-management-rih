// `npm run test:perf:accountability` (F-026 T003; TS-20; NFR-001, NFR-PERF-02, NFR-PERF-03): the accountability list and
// board on the started system, simulated, Local pack. The global setup starts everything as `npm run start:local` does.
// Only quick loads run here; the 95% measure over many loads belongs to the end-to-end performance pass (WVR-PERF-01).
// Results: test-results/accountability-performance.json.
import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
import { createLocalCertificate } from "../../scripts/create-local-certificate";

// The web app reads the local certificate when it starts, which is before the global setup runs.
createLocalCertificate();

export default defineConfig({
  testDir: ".",
  testMatch: "accountability-pages.perf.ts",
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
