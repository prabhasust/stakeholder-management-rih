// The offline run of F-035's suites (T077, TS-30; NFR-003, NFR-INT-09, NFR-INT-10, FR-026): the same tests, with every connection to
// a host other than this computer refused by `tests/support/offline-setup.ts` (F-005's blocker, reused).
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    exclude: [
      ...configDefaults.exclude, "tests/e2e/**", ".sdd/**",
      // Starts the offline run; inside it, it would start itself again.
      "tests/integration/activity-offline.test.ts",
    ],
    environment: "node",
    // This run shares the machine with the suite that started it, so a test that takes 1 s alone can pass 5 s here.
    testTimeout: 60_000,
    globalSetup: ["tests/helpers/global-setup.ts"],
    setupFiles: ["tests/support/offline-setup.ts"],
    include: ["tests/**/activity-*.test.ts", "tests/**/access-probe-activity.test.ts", "tests/**/record-store-f035*.test.ts"],
  },
  esbuild: { jsx: "automatic" },
});
