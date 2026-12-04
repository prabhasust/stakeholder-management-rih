// `npm run start:background`: the background service in simulated mode on a developer workstation (FR-002, SIM-RT-04).
// It sets the simulation profile and hands the service the mock-token verifier from tests/stand-ins/.
// This script is the one place outside tests that imports a stand-in. It is not part of the service package,
// so a deployed service can never carry it (T-21). Start the mocks first with `npm run start:local`.
import { readFileSync } from "node:fs";
import { createLocalStoreCredentialSource } from "../connectors/power-automate";
import type { TargetLimits } from "../connectors/shared/types";
import { createAccessDecisionSource } from "../services/background/src/adapters/access-decision-source";
import { startBackgroundService, type BackgroundService } from "../services/background/src/main";
import { seededGroupsOfRole, seededSettingsStore } from "../tests/support/seeded-access-settings";
import { createAuditLogDouble, createCon13Double } from "../tests/stand-ins/con-13-and-audit-log-double";
import { createMockTokenCallerVerifier, type MockTokenCallerVerifier } from "../tests/stand-ins/mock-token-caller-verifier";
import { createTestElevation } from "../tests/stand-ins/test-elevation";
import { createTestHubUserList } from "../tests/stand-ins/test-hub-user-list";

/**
 * `verifier`: F-009 (T047) passes the one the backend's job-control relay mints its tokens with, when `start:local`
 * runs this service in its own process. Alone, the script makes its own.
 */
export async function startBackgroundSimulated(
  env: Record<string, string | undefined> = process.env,
  verifier: MockTokenCallerVerifier = createMockTokenCallerVerifier(),
): Promise<BackgroundService> {
  const limits = JSON.parse(readFileSync("tests/fixtures/con-09-test-limits.json", "utf8")) as TargetLimits;

  const service = await startBackgroundService({
    verifier,
    auditLog: createAuditLogDouble(),
    alertDelivery: createCon13Double({ systemAcceptsGeneral: true }),
    hubUsers: createTestHubUserList([]),
    elevation: createTestElevation(),
    // F-006 (FR-025): job actions are decided from the token's groups and the seeded access settings.
    access: createAccessDecisionSource({ settingsStore: seededSettingsStore() }),
    // The simulation profile is set here, so a developer cannot start this script as a client environment.
    env: { ...env, ENVIRONMENT_PROFILE: "simulation", JOB_TRIGGER_RULE: env.JOB_TRIGGER_RULE ?? "simulation" },
    // The mock key comes from the local store that stands in for the key vault: set CON09_MOCK_KEY to the credential of a flows mock run.
    con09: { limits, credentialSource: createLocalStoreCredentialSource("CON09_MOCK_KEY") },
  });

  // Mock bearers for trying the interface by hand. They only work against this process.
  process.stderr.write(`start-background: url=http://127.0.0.1:${service.port} result=ready\n`);
  process.stderr.write(`start-background: scenario-engine bearer=${verifier.issueToken("scenario-engine")}\n`);
  process.stderr.write(`start-background: hub-administrator bearer=${verifier.issueToken("hub-administrator", "user-admin-1", seededGroupsOfRole("hub_administrator"))}\n`);
  return service;
}

if (process.argv[1]?.endsWith("start-background-simulated.ts")) {
  startBackgroundSimulated().catch((error: unknown) => {
    process.stderr.write(`start-background: result=failure reason=${(error as Error).message}\n`);
    process.exit(1);
  });
}
