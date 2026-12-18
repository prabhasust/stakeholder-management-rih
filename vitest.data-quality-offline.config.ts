// The offline run of F-031's suites (T116, TS-46; NFR-004, NFR-INT-09, SIM-ENV-05): the same tests, with every connection to a host other than
// this computer refused by `tests/support/offline-setup.ts` (F-005's blocker, reused).
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    exclude: [
      ...configDefaults.exclude, "tests/e2e/**", ".sdd/**",
      // Starts the offline run; inside it, it would start itself again.
      "tests/integration/data-quality-offline.test.ts",
    ],
    environment: "node",
    // This run shares the machine with the suite that started it, so a test that takes 1 s alone can pass 5 s here.
    testTimeout: 60_000,
    globalSetup: ["tests/helpers/global-setup.ts"],
    setupFiles: ["tests/support/offline-setup.ts"],
    include: [
      "tests/**/data-quality-*.test.ts", "tests/**/digest-*.test.ts", "tests/**/interaction-confirmed-on.test.ts", "tests/**/activity-no-digest.test.ts",
      "tests/unit/access-model-data-quality.test.ts", "tests/unit/navigation-data-quality.test.ts", "tests/unit/server-data-quality-routes.test.ts",
      "tests/unit/settings-catalogue-data-quality.test.ts",
    ],
  },
  esbuild: { jsx: "automatic" },
});
