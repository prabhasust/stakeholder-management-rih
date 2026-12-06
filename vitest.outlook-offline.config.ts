// The offline run of the F-017 suites (T-OFF-01; NFR-003): the same tests, with every connection to a host other than
// this computer refused by `tests/support/offline-setup.ts` (F-005's blocker, reused).
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    exclude: [
      ...configDefaults.exclude, "tests/e2e/**", ".sdd/**",
      // This file starts the offline run; inside it, it would start itself again.
      "tests/integration/outlook-offline.test.ts",
    ],
    environment: "node",
    globalSetup: ["tests/helpers/global-setup.ts"],
    setupFiles: ["tests/support/offline-setup.ts"],
    include: ["tests/**/outlook-*.test.ts"],
  },
  esbuild: { jsx: "automatic" },
});
