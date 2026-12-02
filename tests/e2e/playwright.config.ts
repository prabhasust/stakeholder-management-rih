// Playwright configuration (FR-002, NFR-001): `global-setup.ts` starts the local mocks and the backend with the code
// `npm run start:local` uses, the web dev server starts with `npm run dev:web`, and the specs in this folder run
// against the fixture seed. One difference from a person's `npm run start:local`: the setup starts the suite in its own
// process, because the specs need the run's mock-control credential, which is made fresh at each start.
import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { createLocalCertificate } from "../../scripts/create-local-certificate";

// A machine with no downloaded Playwright browser can use an installed Chrome: set SRIH_BROWSER_CHANNEL=chrome,
// or have Google Chrome in the usual place on macOS.
function browserChannel(): string | undefined {
  if (process.env.SRIH_BROWSER_CHANNEL) return process.env.SRIH_BROWSER_CHANNEL;
  return existsSync("/Applications/Google Chrome.app") ? "chrome" : undefined;
}

const repositoryRoot = resolve(__dirname, "../..");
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
    baseURL: "https://127.0.0.1:5173",
    // The local certificate is self-signed.
    ignoreHTTPSErrors: true,
    channel: browserChannel(),
  },
  webServer: {
    command: "npm run dev:web",
    cwd: repositoryRoot,
    url: "https://127.0.0.1:5173/",
    ignoreHTTPSErrors: true,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
