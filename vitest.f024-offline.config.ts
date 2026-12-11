// The offline run of the F-024 document suites (T096, TS-33; NFR-003, NFR-INT-10, NFR-INT-11): the same tests, with every
// connection to a host other than this computer refused by `tests/support/offline-setup.ts` (F-005's blocker, reused).
// With DOCUMENT_OFFLINE_FIXTURE=1 it runs only the fixture that makes one outbound call, to prove the blocker fails a run.
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    exclude: [
      ...configDefaults.exclude, "tests/e2e/**", ".sdd/**",
      // This file's own starter would start itself again; F-007's offline test starts its own offline run.
      "tests/integration/document-offline.test.ts",
      "tests/integration/document-store-offline.test.ts",
    ],
    environment: "node",
    // This run shares the machine with the suite that started it, so a test that takes 1 s alone can pass 5 s here.
    testTimeout: 30_000,
    globalSetup: ["tests/helpers/global-setup.ts"],
    setupFiles: ["tests/support/offline-setup.ts"],
    include: process.env.DOCUMENT_OFFLINE_FIXTURE === "1"
      ? ["tests/fixtures/offline/outbound-call.fixture.ts"]
      : [
        "tests/**/document-*.test.ts", "tests/**/access-probe-documents.test.ts",
        // The live-mode refusals of CON-08 and CON-12, which the document doors also use.
        "tests/unit/record-store-settings.test.ts", "tests/integration/connector-modes-and-classes.test.ts",
      ],
  },
  esbuild: { jsx: "automatic" },
});
