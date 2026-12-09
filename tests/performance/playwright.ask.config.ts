// The Ask pane's speed run (F-028 T027, NFR-PERF-05 [Proposed], T-SPEED-01): the system starts as for the end-to-end tests
// (simulated mode, `tests/e2e/global-setup.ts`), and the one spec asks every seeded question from the pane.
// Run: npx playwright test --config tests/performance/playwright.ask.config.ts
// Result: .local/ask-pane-speed.json (not committed).
import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
import { createLocalCertificate } from "../../scripts/create-local-certificate";

createLocalCertificate();

export default defineConfig({
  testDir: "..",
  testMatch: ["performance/ask-pane-speed.spec.ts"],
  globalSetup: "../e2e/global-setup.ts",
  workers: 1,
  timeout: 600_000,
  use: {
    // The web app's address for this run, set by global-setup.ts (free ports) before the test workers load this file.
    baseURL: process.env.SRIH_E2E_WEB_ORIGIN ?? "https://127.0.0.1:5173",
    ignoreHTTPSErrors: true,
    channel: process.env.SRIH_BROWSER_CHANNEL ?? (existsSync("/Applications/Google Chrome.app") ? "chrome" : undefined),
    viewport: { width: 1280, height: 900 },
  },
});
