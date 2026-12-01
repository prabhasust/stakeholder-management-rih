// Playwright configuration (FR-002, NFR-001): starts the local mocks and the backend with `npm run start:local`, and the
// web dev server with `npm run dev:web`, then runs the specs in this folder against the fixture seed.
// `SRIH_TEST_HARNESS=1` is what lets start:local accept the test-only --identity-seed option.
import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { writeE2eIdentitySeed } from "./e2e-seed";

// A machine with no downloaded Playwright browser can use an installed Chrome: set SRIH_BROWSER_CHANNEL=chrome,
// or have Google Chrome in the usual place on macOS.
function browserChannel(): string | undefined {
  if (process.env.SRIH_BROWSER_CHANNEL) return process.env.SRIH_BROWSER_CHANNEL;
  return existsSync("/Applications/Google Chrome.app") ? "chrome" : undefined;
}

const repositoryRoot =resolve(__dirname, "../..");
const seedPath = writeE2eIdentitySeed();

export default defineConfig({
  testDir: ".",
  testMatch: "*.spec.ts",
  // One identity mock serves every test, so tests run one after another.
  workers: 1,
  timeout: 60_000,
  use: {
    baseURL: "https://127.0.0.1:5173",
    // The local certificate is self-signed.
    ignoreHTTPSErrors: true,
    channel: browserChannel(),
  },
  webServer: [
    {
      command: `npx tsx scripts/start-local.ts --identity-seed ${seedPath}`,
      cwd: repositoryRoot,
      env: { SRIH_TEST_HARNESS: "1" },
      url: "https://127.0.0.1:4443/health/live",
      ignoreHTTPSErrors: true,
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: "npm run dev:web",
      cwd: repositoryRoot,
      url: "https://127.0.0.1:5173/",
      ignoreHTTPSErrors: true,
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
