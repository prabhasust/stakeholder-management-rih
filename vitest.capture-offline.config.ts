// The offline run of F-018's capture suites (T077, TS-43; NFR-001, NFR-INT-09): the same tests, with every connection to
// a host other than this computer refused by `tests/support/offline-setup.ts` (F-005's blocker, reused). Kept out of
// `vitest.offline.config.ts` so that run stays inside its 600 s limit (as F-014 and F-019 did).
// Run: npm test -- --config vitest.capture-offline.config.ts
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    exclude: [...configDefaults.exclude, "tests/e2e/**", ".sdd/**"],
    environment: "node",
    globalSetup: ["tests/helpers/global-setup.ts"],
    setupFiles: ["tests/support/offline-setup.ts"],
    include: ["tests/**/capture-*.test.ts", "tests/contract/calendar-port-1-1.test.ts", "tests/contract/record-store-confirmed-create.test.ts"],
  },
  esbuild: { jsx: "automatic" },
});
