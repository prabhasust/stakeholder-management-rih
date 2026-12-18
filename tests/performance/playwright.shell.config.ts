// `npm run test:perf:shell` (F-010 FR-024, NFR-PERF-02, NFR-PERF-11, SC-007): the shell's speed on the production build.
// The mocks and the backend start as for the end-to-end tests (simulated mode); the web app is built with `vite build`
// and served by `vite preview` on the address the identity mock knows. Results: test-results/shell-performance.json.
import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createLocalCertificate } from "../../scripts/create-local-certificate";

const repositoryRoot = resolve(__dirname, "../..");
// The build goes to the system's temporary folder (as tests/helpers/web-build.ts does), not apps/web/dist: the
// foundation scan reads every file under apps/, and a minified build is not source. Not test-results/ either, because
// Playwright empties that folder when a run starts.
const buildFolder = join(tmpdir(), "srih-shell-performance-build");
createLocalCertificate();
// The preview server below takes the settings port 5173, the address the identity mock knows, so this run keeps the
// settings ports (tests/e2e/global-setup.ts starts on free ports otherwise).
process.env.SRIH_E2E_PORTS = "settings";

export default defineConfig({
  testDir: "..",
  // The performance spec, and the framing-header spec (T112): the dev server and the preview server send the same
  // frame-ancestors header, so the header test runs against both (npm run test:e2e uses the dev server).
  testMatch: ["performance/*.perf.spec.ts", "e2e/shell-headers.spec.ts"],
  globalSetup: "../e2e/global-setup.ts",
  workers: 1,
  timeout: 300_000,
  use: {
    baseURL: "https://127.0.0.1:5173",
    ignoreHTTPSErrors: true,
    channel: process.env.SRIH_BROWSER_CHANNEL ?? (existsSync("/Applications/Google Chrome.app") ? "chrome" : undefined),
    viewport: { width: 1280, height: 900 },
  },
  webServer: {
    command:
      `npx vite build --config apps/web/vite.config.ts --outDir "${buildFolder}" --emptyOutDir` +
      ` && npx vite preview --config apps/web/vite.config.ts --outDir "${buildFolder}"`,
    cwd: repositoryRoot,
    url: "https://127.0.0.1:5173/",
    ignoreHTTPSErrors: true,
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
