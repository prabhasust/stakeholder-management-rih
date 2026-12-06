// The offline run of F-014's register and internal-people suites (T037, TS-41; NFR-INT-09, NFR-INT-10): the same tests, with
// every connection to a host other than this computer refused by `tests/support/offline-setup.ts` (F-005's blocker, reused).
// They moved out of `vitest.offline.config.ts` (F-050 T041) so each offline run stays inside its 600 s limit.
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    exclude: [
      ...configDefaults.exclude, "tests/e2e/**", ".sdd/**",
      // Starts the offline run; inside it, it would start itself again.
      "tests/integration/register-offline.test.ts",
      // F-050's card-view suite runs in `design-system-offline.test.ts`.
      "tests/system/register-card-view.test.ts",
    ],
    environment: "node",
    globalSetup: ["tests/helpers/global-setup.ts"],
    setupFiles: ["tests/support/offline-setup.ts"],
    include: ["tests/**/register-*.test.ts", "tests/**/internal-people-*.test.ts"],
  },
  esbuild: { jsx: "automatic" },
});
