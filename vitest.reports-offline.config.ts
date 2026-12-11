// The offline run of F-027's tests (T064, T-OFF-01; NFR-004, NFR-INT-09): the same tests, with every connection to a
// host other than this computer refused by `tests/support/offline-setup.ts` (F-005's blocker, reused), so they pass
// with no tenant and no internet. Run: `npm test -- --config vitest.reports-offline.config.ts --maxWorkers=3`.
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    // Many of these tests start the whole local system; with several at once a 1 s test can pass 5 s.
    testTimeout: 30_000,
    globalSetup: ["tests/helpers/global-setup.ts"],
    setupFiles: ["tests/support/offline-setup.ts"],
    include: [
      "tests/{unit,contract,system,security,integration}/reports-*.test.ts",
      // The three of this feature's tests whose names do not start with "reports-".
      "tests/system/access-probe-reports.test.ts",
      "tests/unit/powerbi-theme.test.ts",
      "tests/unit/f027-carried-requirements.test.ts",
    ],
  },
  esbuild: { jsx: "automatic" },
});
