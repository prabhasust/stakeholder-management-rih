// `npm run test:perf:interactions` (F-016 T036; TS-32; NFR-001, NFR-PERF-02, NFR-PERF-03, SC-010): a person page and an
// organisation page with the first timeline page, and the timeline's keyword filter, on the started system, simulated,
// Local pack. The global setup starts everything as `npm run start:local` does, the web app included. The store-call
// part starts a second system of its own in the test process so the records mock's request log can be read.
// Results: test-results/interaction-timeline-performance.json.
import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
import { createLocalCertificate } from "../../scripts/create-local-certificate";

// The web app reads the local certificate when it starts, which is before the global setup runs.
createLocalCertificate();

export default defineConfig({
  testDir: ".",
  testMatch: "interaction-timeline-performance.spec.ts",
  globalSetup: "../e2e/global-setup.ts",
  workers: 1,
  // 40 loads of each page and 40 keyword filters, one after another, with the identity mock's wait between parts.
  timeout: 1_200_000,
  use: {
    baseURL: "https://127.0.0.1:5173",
    ignoreHTTPSErrors: true,
    channel: process.env.SRIH_BROWSER_CHANNEL ?? (existsSync("/Applications/Google Chrome.app") ? "chrome" : undefined),
    viewport: { width: 1280, height: 900 },
  },
});
