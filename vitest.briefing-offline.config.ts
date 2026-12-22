// The offline run of F-030's briefing suites (T-OFF-01; NFR-004, NFR-INT-09): the same tests, with every connection to a host other
// than this computer refused by `tests/support/offline-setup.ts` (F-005's blocker, reused).
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    exclude: [
      ...configDefaults.exclude, "tests/e2e/**", ".sdd/**",
      // Starts the offline run; inside it, it would start itself again.
      "tests/integration/briefing-offline.test.ts",
    ],
    environment: "node",
    // This run shares the machine with the suite that started it, so a test that takes 1 s alone can pass 5 s here.
    testTimeout: 30_000,
    globalSetup: ["tests/helpers/global-setup.ts"],
    setupFiles: ["tests/support/offline-setup.ts"],
    include: [
      "tests/integration/briefing-generate.test.ts", "tests/integration/briefing-history.test.ts",
      "tests/integration/briefing-ai-interim.test.ts", "tests/security/briefing-fence.test.ts",
    ],
  },
  esbuild: { jsx: "automatic" },
});
