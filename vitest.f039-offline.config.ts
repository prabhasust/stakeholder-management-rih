// The offline run of the F-039 suites (T-OFF-01; FR-026, SC-005): the same tests, with every connection to a host other than
// this computer refused by `tests/support/offline-setup.ts` (F-005's blocker, reused).
// With F039_OFFLINE_FIXTURE=1 it runs only the fixture that makes one outbound call, to prove the blocker fails a run.
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // The test that starts this run is left out, or it would start itself again.
    exclude: [...configDefaults.exclude, "tests/e2e/**", ".sdd/**", "tests/integration/f039-offline.test.ts"],
    environment: "node",
    globalSetup: ["tests/helpers/global-setup.ts"],
    setupFiles: ["tests/support/offline-setup.ts"],
    include: process.env.F039_OFFLINE_FIXTURE === "1"
      ? ["tests/fixtures/offline/outbound-call.fixture.ts"]
      : ["tests/**/f039-*.test.ts", "tests/**/con-19-*.test.ts", "tests/**/con-20-*.test.ts", "tests/**/con-21-*.test.ts"],
  },
  esbuild: { jsx: "automatic" },
});
