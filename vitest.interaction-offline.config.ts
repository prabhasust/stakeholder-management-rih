// The offline run of the F-016 suites (T038, TS-35; NFR-003, NFR-INT-10): the interaction and timeline tests, with every
// connection to a host other than this computer refused by `tests/support/offline-setup.ts`, and no tenant.
// `npm test -- --config vitest.interaction-offline.config.ts`.
// It is apart from `vitest.offline.config.ts` because `tests/integration/records-offline.test.ts` runs that whole config
// inside a ten-minute limit, and these suites pushed it past the limit.
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    exclude: [...configDefaults.exclude, "tests/e2e/**", ".sdd/**"],
    environment: "node",
    globalSetup: ["tests/helpers/global-setup.ts"],
    setupFiles: ["tests/support/offline-setup.ts"],
    include: ["tests/**/interaction-*.test.ts", "tests/**/interaction-*.test.tsx", "tests/**/timeline-*.test.ts", "tests/**/timeline-*.test.tsx"],
  },
  esbuild: { jsx: "automatic" },
});
