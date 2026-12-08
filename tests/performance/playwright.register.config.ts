// `npm run test:perf:register` (F-014 T015; TS-39; NFR-001, NFR-PERF-02, NFR-PERF-03): the stakeholder list, the
// person and organisation pages and the register search on the started system, simulated, Local pack. The global
// setup starts everything as `npm run start:local` does, the web app included. The store-call budgets and the wide
// organisation start a second system of their own in the test process (`startSystem()`), so the records mock's
// request log can be read. Results: test-results/register-performance.json.
import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
import { createLocalCertificate } from "../../scripts/create-local-certificate";

// The web app reads the local certificate when it starts, which is before the global setup runs.
createLocalCertificate();

export default defineConfig({
  testDir: ".",
  testMatch: "register-pages.perf.ts",
  globalSetup: "../e2e/global-setup.ts",
  workers: 1,
  // 200 loads of each of three pages and 200 searches, one after another, plus the store-call part.
  timeout: 2_400_000,
  use: {
    // The web app's address for this run, set by global-setup.ts (free ports) before the test workers load this file.
    baseURL: process.env.SRIH_E2E_WEB_ORIGIN ?? "https://127.0.0.1:5173",
    ignoreHTTPSErrors: true,
    channel: process.env.SRIH_BROWSER_CHANNEL ?? (existsSync("/Applications/Google Chrome.app") ? "chrome" : undefined),
    viewport: { width: 1280, height: 900 },
  },
});
