// The offline run of the F-015 suites (T039, TS-25; NFR-003, NFR-INT-09, NFR-INT-10): the role lens, role suggestion and RS-21 tests,
// with every connection to a host other than this computer refused by `tests/support/offline-setup.ts`, and no tenant.
// `npm test -- --config vitest.role-lens-offline.config.ts`.
// It is apart from `vitest.offline.config.ts` for the reason `vitest.interaction-offline.config.ts` is: the whole offline run has a
// time limit these suites would push it past.
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    exclude: [...configDefaults.exclude, "tests/e2e/**", ".sdd/**"],
    environment: "node",
    globalSetup: ["tests/helpers/global-setup.ts"],
    setupFiles: ["tests/support/offline-setup.ts"],
    include: ["tests/**/role-lens-*.test.ts", "tests/**/role-lens-*.test.tsx", "tests/**/role-suggest*.test.ts", "tests/**/rs21-*.test.ts"],
  },
  esbuild: { jsx: "automatic" },
});
