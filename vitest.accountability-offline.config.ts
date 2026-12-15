// The offline run of F-026's accountability suites (T058, TS-21; NFR-003, NFR-INT-10, NFR-INT-11): the same tests, with
// every connection to a host other than this computer refused by `tests/support/offline-setup.ts` (F-005's blocker, reused).
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    exclude: [
      ...configDefaults.exclude, "tests/e2e/**", ".sdd/**",
      // Starts the offline run; inside it, it would start itself again.
      "tests/system/accountability-offline.test.ts",
    ],
    environment: "node",
    // This run shares the machine with the suite that started it, so a test that takes 1 s alone can pass 5 s here.
    testTimeout: 30_000,
    globalSetup: ["tests/helpers/global-setup.ts"],
    setupFiles: ["tests/support/offline-setup.ts"],
    include: [
      "tests/**/accountability-*.test.ts", "tests/system/access-probe-accountability.test.ts",
      "tests/contract/record-store-f026.contract.test.ts",
      "apps/web/src/features/accountability/**/*.test.tsx", "apps/web/src/shared/records/PinnedGroups.test.tsx",
    ],
  },
  esbuild: { jsx: "automatic" },
});
