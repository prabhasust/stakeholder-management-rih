// The offline run of the F-020 suites (T071, T-OFFL-01; NFR-001, NFR-INT-09, SIM-MCK-14): the same tests, with every connection
// to a host other than this computer refused by `tests/support/offline-setup.ts` (F-005's blocker, reused). It has its own wrapper
// so no other offline run goes past its time limit (as F-018 and F-019 did).
// With AI_CAPTURE_OFFLINE_FIXTURE=1 it runs only the fixture that makes one outbound call, to prove the blocker fails a run and
// names the host.
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // The test that starts this run is left out, or it would start itself again.
    exclude: [...configDefaults.exclude, "tests/e2e/**", ".sdd/**", "tests/integration/ai-capture-offline.test.ts"],
    environment: "node",
    globalSetup: ["tests/helpers/global-setup.ts"],
    setupFiles: ["tests/support/offline-setup.ts"],
    include: process.env.AI_CAPTURE_OFFLINE_FIXTURE === "1"
      ? ["tests/fixtures/offline/outbound-call.fixture.ts"]
      : [
        // Every file F-020 named for itself, and the three that carry the connector operation's name.
        "tests/**/ai-capture-*.test.ts", "tests/**/ai-capture-*.test.tsx",
        "tests/contract/assistant-capture-proposal.test.ts", "tests/integration/assistant-capture-faults.test.ts",
        "tests/unit/assistant-capture-mode.test.ts", "tests/unit/capture-proposal-reader.test.ts",
      ],
  },
  esbuild: { jsx: "automatic" },
});
