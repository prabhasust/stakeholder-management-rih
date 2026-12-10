// Playwright configuration (FR-002, NFR-001): `global-setup.ts` starts the whole system, the web app included, through
// the shared helper over the one definition `npm run start:local` uses (F-013 FR-004), and the specs in this folder run
// against it. One difference from a person's `npm run start:local`: the setup starts the system in its own process,
// because the specs need the run's mock-control credential, which is made fresh at each start.
import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
import { createLocalCertificate } from "../../scripts/create-local-certificate";

// A machine with no downloaded Playwright browser can use an installed Chrome: set SRIH_BROWSER_CHANNEL=chrome,
// or have Google Chrome in the usual place on macOS.
function browserChannel(): string | undefined {
  if (process.env.SRIH_BROWSER_CHANNEL) return process.env.SRIH_BROWSER_CHANNEL;
  return existsSync("/Applications/Google Chrome.app") ? "chrome" : undefined;
}

// The web dev server reads the local certificate when it starts, which is before the global setup runs.
createLocalCertificate();

export default defineConfig({
  testDir: ".",
  testMatch: "*.spec.ts",
  globalSetup: "./global-setup.ts",
  // One identity mock serves every test, so tests run one after another.
  workers: 1,
  timeout: 60_000,
  use: {
    // The web app's address for this run, set by global-setup.ts (free ports) before the test workers load this file.
    baseURL: process.env.SRIH_E2E_WEB_ORIGIN ?? "https://127.0.0.1:5173",
    // The local certificate is self-signed.
    ignoreHTTPSErrors: true,
    channel: browserChannel(),
  },
});
