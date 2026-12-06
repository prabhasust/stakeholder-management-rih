// The offline run of the F-050 suites (T-OFF-01; NFR-003, NFR-INT-09): the same tests, with every connection to a host other
// than this computer refused by `tests/support/offline-setup.ts` (F-005's blocker, reused). It exists so the F-005 offline run
// (`records-offline.test.ts`) stays inside its 600 s limit: the card-view suite moved here from it.
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    exclude: [
      ...configDefaults.exclude, "tests/e2e/**", ".sdd/**",
      // This file starts the offline run; inside it, it would start itself again.
      "tests/integration/design-system-offline.test.ts",
    ],
    environment: "node",
    globalSetup: ["tests/helpers/global-setup.ts"],
    setupFiles: ["tests/support/offline-setup.ts"],
    include: [
      "tests/system/register-card-view.test.ts", "tests/system/trust-facts.test.ts", "tests/system/design-system-started.test.ts",
      "tests/unit/design-system-pack.test.ts", "tests/security/design-system-*.test.ts",
    ],
  },
  esbuild: { jsx: "automatic" },
});
