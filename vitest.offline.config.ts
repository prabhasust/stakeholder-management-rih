// The offline run of the F-005 suite (T-OFF-01; NFR-004, NFR-INT-09): the same tests, with every connection to a
// host other than this computer refused by `tests/support/offline-setup.ts`.
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    exclude: [...configDefaults.exclude, "tests/e2e/**", ".sdd/**", "tests/integration/records-offline.test.ts"],
    environment: "node",
    globalSetup: ["tests/helpers/global-setup.ts"],
    setupFiles: ["tests/support/offline-setup.ts"],
    include: [
      "tests/**/record-*.test.ts", "tests/**/records-*.test.ts", "tests/performance/record-*.test.ts",
    ],
  },
  esbuild: { jsx: "automatic" },
});
