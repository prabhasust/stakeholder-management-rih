// The offline run of the F-019 suites (T-OFF-01; NFR-004, NFR-INT-09): the same tests, with every connection to a host
// other than this computer refused by `tests/support/offline-setup.ts` (F-005's blocker, reused). These suites ran
// inside `vitest.offline.config.ts`; they have their own wrapper so `records-offline` stays under its 600 s limit.
// With ASSISTANT_OFFLINE_FIXTURE=1 it runs only the fixture that makes one outbound call, to prove the blocker fails
// a run and names the host.
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // The test that starts this run is left out, or it would start itself again.
    exclude: [...configDefaults.exclude, "tests/e2e/**", ".sdd/**", "tests/integration/assistant-offline.test.ts", "tests/integration/ask-offline.test.ts"],
    environment: "node",
    globalSetup: ["tests/helpers/global-setup.ts"],
    setupFiles: ["tests/support/offline-setup.ts"],
    include: process.env.ASSISTANT_OFFLINE_FIXTURE === "1"
      ? ["tests/fixtures/offline/outbound-call.fixture.ts"]
      // F-028 (T-OFF-01): ASK_OFFLINE=1 runs only the Ask pane's tests, so each wrapper stays inside its time limit.
      : process.env.ASK_OFFLINE === "1"
        ? ["tests/**/ask-*.test.ts", "tests/**/ask-pane-*.test.tsx", "tests/unit/bff-client-signal.test.ts"]
        : ["tests/**/assistant-*.test.ts", "tests/unit/f019-*.test.ts"],
  },
  esbuild: { jsx: "automatic" },
});
