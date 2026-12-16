// The offline run of F-022's suites (T063, T-OFF-01; NFR-004, NFR-INT-10, NFR-INT-11): the same tests, with every connection to a host other
// than this computer refused by `tests/support/offline-setup.ts` (F-005's blocker, reused). The suites that start the whole system are left out
// of this run: they cannot start until seed GEN-034 has a review record (see implementation-notes.md), so they are reported as not run.
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    exclude: [
      ...configDefaults.exclude, "tests/e2e/**", ".sdd/**",
      // Starts this run; inside it, it would start itself again.
      "tests/system/f022-offline.test.ts",
      // Start the whole system.
      "tests/system/f022-started-system.test.ts", "tests/system/f022-issue-reads.test.ts", "tests/system/f022-record-pages.test.ts",
    ],
    environment: "node",
    // This run shares the machine with the suite that started it, so a test that takes 1 s alone can pass 5 s here.
    testTimeout: 30_000,
    globalSetup: ["tests/helpers/global-setup.ts"],
    setupFiles: ["tests/support/offline-setup.ts"],
    include: ["tests/**/f022-*.test.{ts,tsx}","apps/web/src/features/message-library/**/*.test.tsx", "apps/web/src/features/issues/**/*.test.tsx"],
  },
  esbuild: { jsx: "automatic" },
});
