// The offline run of the F-006 suites (T100, T-OFF-01; NFR-001, NFR-INT-09): the same tests, with every connection to
// a host other than this computer refused by `tests/support/offline-setup.ts`. With ACCESS_OFFLINE_FIXTURE=1 it runs
// only the fixture that makes one outbound call, to prove the blocker fails a run and names the host.
import { configDefaults, defineConfig } from "vitest/config";

const F006_SUITES = [
  "tests/**/access-*.test.ts",
  "tests/unit/generator-access-*.test.ts",
  "tests/unit/records-mock-access-decision.test.ts",
  "tests/unit/record-store-service-identity.test.ts",
  "tests/unit/environment-profile-repair-group.test.ts",
  "tests/unit/siem-rules/access-repair-rule.test.ts",
  "tests/integration/records-mock-access-log.test.ts",
];

export default defineConfig({
  test: {
    // The test that starts this run is left out, or it would start itself again.
    exclude: [...configDefaults.exclude, "tests/e2e/**", ".sdd/**", "tests/integration/access-offline.test.ts"],
    environment: "node",
    globalSetup: ["tests/helpers/global-setup.ts"],
    setupFiles: ["tests/support/offline-setup.ts"],
    include: process.env.ACCESS_OFFLINE_FIXTURE === "1" ? ["tests/fixtures/offline/outbound-call.fixture.ts"] : F006_SUITES,
  },
  esbuild: { jsx: "automatic" },
});
