// The offline run of the F-041 suites (T-OFF-01; NFR-004, NFR-INT-09): the same tests, with every connection to a host
// other than this computer refused by `tests/support/offline-setup.ts` (F-005's blocker, reused).
// With SAAS_OFFLINE_FIXTURE=1 it runs only the fixture that makes one outbound call, to prove the blocker fails a run.
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // The test that starts this run is left out, or it would start itself again.
    exclude: [...configDefaults.exclude, "tests/e2e/**", ".sdd/**", "tests/integration/saas-offline.test.ts"],
    environment: "node",
    globalSetup: ["tests/helpers/global-setup.ts"],
    setupFiles: ["tests/support/offline-setup.ts"],
    include: process.env.SAAS_OFFLINE_FIXTURE === "1"
      ? ["tests/fixtures/offline/outbound-call.fixture.ts"]
      : ["tests/**/saas-*.test.ts", "tests/unit/background-item-alerts.test.ts"],
  },
  esbuild: { jsx: "automatic" },
});
