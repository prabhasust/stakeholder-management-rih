// Vitest configuration for F-004 (NFR-001, FR-002).
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Playwright specs under tests/e2e run with `npm run test:e2e`; Vitest must not import them.
    // `.sdd/` holds the feature worktrees, so a run in the main folder must not collect their tests.
    exclude: [...configDefaults.exclude, "tests/e2e/**", ".sdd/**"],
    // Component tests (`*.test.tsx`) opt in to jsdom with a `@vitest-environment jsdom` comment.
    environment: "node",
    // A whole synthetic pack build takes 10 to 20 seconds, and the full run is loaded; the 5-second default failed
    // pack tests on time alone. Assertions are unchanged.
    testTimeout: 120_000,
    // Makes the local TLS certificate once, so parallel workers do not race to write it.
    globalSetup: ["tests/helpers/global-setup.ts"],
    include: ["**/*.test.ts", "**/*.test.tsx"],
  },
  // The root tsconfig has no JSX setting (the web app's own tsconfig does), so say it here for component tests.
  esbuild: { jsx: "automatic" },
});
