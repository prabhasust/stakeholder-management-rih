// The offline run of the F-042 suites (T-OFF-01; NFR-INT-09, NFR-INT-10, SIM-MCK-14): the same tests, with every connection to a host
// other than this computer refused by `tests/support/offline-setup.ts` (F-005's blocker, reused).
// With WIDER_OFFLINE_FIXTURE=1 it runs only the fixture that makes one outbound call, to prove the blocker fails a run.
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // The test that starts this run is left out, or it would start itself again.
    exclude: [...configDefaults.exclude, "tests/e2e/**", ".sdd/**", "tests/integration/wider-backends-offline.test.ts"],
    environment: "node",
    globalSetup: ["tests/helpers/global-setup.ts"],
    setupFiles: ["tests/support/offline-setup.ts"],
    include: process.env.WIDER_OFFLINE_FIXTURE === "1"
      ? ["tests/fixtures/offline/outbound-call.fixture.ts"]
      : [
        "tests/**/warehouse-*.test.ts", "tests/**/reference-database-*.test.ts", "tests/**/reference-read*.test.ts",
        "tests/**/report-push*.test.ts", "tests/**/report-audiences.test.ts", "tests/**/reporting-*.test.ts",
        "tests/**/database-mock*.test.ts", "tests/**/wider-*.test.ts",
      ],
  },
  esbuild: { jsx: "automatic" },
});
