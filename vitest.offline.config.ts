// The offline run of the F-005 suite (T-OFF-01; NFR-004, NFR-INT-09): the same tests, with every connection to a
// host other than this computer refused by `tests/support/offline-setup.ts`.
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    exclude: [
      ...configDefaults.exclude, "tests/e2e/**", ".sdd/**", "tests/integration/records-offline.test.ts",
    ],
    environment: "node",
    globalSetup: ["tests/helpers/global-setup.ts"],
    setupFiles: ["tests/support/offline-setup.ts"],
    include: [
      "tests/**/record-*.test.ts", "tests/**/records-*.test.ts", "tests/performance/record-*.test.ts",
      // F-009 (T057, TS-F009-OFF-01; NFR-003, NFR-INT-09): every F-009 suite runs with no network beyond loopback.
      "tests/**/f009-*.test.ts", "tests/integration/identity-mock-changes.test.ts",
      "tests/integration/identity-engine-intake.test.ts", "tests/**/con-01-member-accounts*.test.ts",
      "tests/integration/pam-identity-bridge.test.ts", "tests/**/bff-job-control-relay.test.ts",
      "tests/unit/confirm-membership.test.ts", "tests/unit/diff-memberships.test.ts",
      "tests/unit/directory-pickup.test.ts", "tests/unit/access-change-events.test.ts",
      "tests/unit/pickup-health*.test.ts", "tests/unit/auth-decision-membership.test.ts",
      "tests/unit/support-access.test.ts", "apps/web/src/features/sign-in/access-refused.test.tsx",
      "apps/web/src/shared/api/bff-client.test.ts",
      // F-014's register and internal-people suites (T037, TS-41) run offline in `register-offline.test.ts`, from
      // `vitest.register-offline.config.ts`. They moved there (F-050 T041) because this run alone took 577 s of its 600 s.
      // F-019's suites run in their own wrapper, `vitest.assistant-offline.config.ts` (T-OFF-01), to keep this run under 600 s.
    ],
  },
  esbuild: { jsx: "automatic" },
});
