// `npm run test:perf:themed` (F-050 T033; TS-20; NFR-PERF-02, FR-012, FR-015, SC-008): every re-themed screen of
// `tests/e2e/design-screens.ts` that can be reloaded, loaded 20 times each in simulated mode on the started
// system, as `npm run start:local` runs it (the web app included). Results: test-results/themed-performance.json.
import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
import { createLocalCertificate } from "../../scripts/create-local-certificate";

// The web app reads the local certificate when it starts, which is before the global setup runs.
createLocalCertificate();

export default defineConfig({
  testDir: ".",
  testMatch: "themed-pages.perf.ts",
  globalSetup: "../e2e/global-setup.ts",
  workers: 1,
  // 20 loads of each screen of the list, one after another; one user can own most of them.
  timeout: 1_800_000,
  use: {
    // A control that never appears fails its screen in seconds instead of holding the run until the test times out.
    actionTimeout: 20_000,
    baseURL: process.env.SRIH_E2E_WEB_ORIGIN ?? "https://127.0.0.1:5173",
    ignoreHTTPSErrors: true,
    channel: process.env.SRIH_BROWSER_CHANNEL ?? (existsSync("/Applications/Google Chrome.app") ? "chrome" : undefined),
    viewport: { width: 1280, height: 900 },
  },
});
