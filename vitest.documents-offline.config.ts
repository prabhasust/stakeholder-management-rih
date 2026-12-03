// The offline run of the F-007 suites (T-OFF-01; NFR-003): the same tests, with every connection to a host other than
// this computer refused by `tests/support/offline-setup.ts` (F-005's blocker, reused).
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    exclude: [
      ...configDefaults.exclude, "tests/e2e/**", ".sdd/**",
      // This file starts the offline run; inside it, it would start itself again.
      "tests/integration/document-store-offline.test.ts",
      // Two of its cases wait for the SYS-010 drive layout, blocked by G02-F007-01 (T027). It reads seed files only,
      // never the network. Put it back when T027 is done (implementation-notes §4a, T077).
      "tests/contract/documents-seed-drives.test.ts",
    ],
    environment: "node",
    globalSetup: ["tests/helpers/global-setup.ts"],
    setupFiles: ["tests/support/offline-setup.ts"],
    include: ["tests/**/document-store-*.test.ts", "tests/**/documents-*.test.ts"],
  },
  esbuild: { jsx: "automatic" },
});
