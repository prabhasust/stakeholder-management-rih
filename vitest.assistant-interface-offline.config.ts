// The offline run of the F-029 suites (T-OFFLINE-01; NFR-001, NFR-INT-09, SIM-ENV-05): the same tests, with every connection to a
// host other than this computer refused by `tests/support/offline-setup.ts` (F-005's blocker, reused).
// With ASSISTANT_INTERFACE_OFFLINE_FIXTURE=1 it runs only the fixture that makes one outbound call, to prove the blocker fails a run.
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    exclude: [
      ...configDefaults.exclude,
      "tests/e2e/**",
      ".sdd/**",
      // The test that starts this run is left out, or it would start itself again.
      "tests/security/assistant-interface/offline.test.ts",
      // Its started-system block needs the whole system, which needs the GEN-038 directory review record that a person has not
      // written. Its in-process blocks are covered by the files above and run in the ordinary run.
      "tests/integration/assistant-interface/client-mock.test.ts",
    ],
    environment: "node",
    globalSetup: ["tests/helpers/global-setup.ts"],
    setupFiles: ["tests/support/offline-setup.ts"],
    include: process.env.ASSISTANT_INTERFACE_OFFLINE_FIXTURE === "1"
      ? ["tests/fixtures/offline/outbound-call.fixture.ts"]
      : [
          "tests/contract/assistant-interface/**/*.test.ts",
          "tests/integration/assistant-interface/**/*.test.ts",
          "tests/security/assistant-interface/**/*.test.ts",
          "tests/unit/assistant-interface/**/*.test.ts",
        ],
    // The leak sweep alone takes about 75 s and the in-process hubs start slowly when files run side by side.
    testTimeout: 120_000,
    hookTimeout: 120_000,
  },
  esbuild: { jsx: "automatic" },
});
