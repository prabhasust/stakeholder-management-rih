// Privileged access mock (SYS-012, stands in for the client's tool; serves CON-14). Test code only (NFR-INT-10).
// It copies the interface in a way that is early warning, not proof: it applies a copy of the contract's rules.
// It has no seed and sends nothing to any other mock, the monitoring mock included (D-Q11).
import type { BackendRouter } from "../shared/backend-router";
import { loadContractChecks } from "../shared/contract-checks";
import type { MockRunManager, RunClock } from "../shared/run-manager";
import { createRouteHandler } from "./routes";
import { PamState } from "./state";

export const PAM_CONTRACT_PATH = "specs/008-audit-labels-security-monitoring/contracts/privileged-access-mock.openapi.yaml";

export interface PrivilegedAccessMockOptions {
  /**
   * The time the scenario runs on. A test passes a clock it can move, so a request can lapse at minute 60 in no real
   * time. It is separate from the run's own clock because a mock credential expires after 60 minutes of that clock.
   */
  clock?: RunClock;
}

/** Mounts the mock's routes under `/pam` on the mock server's router, with one state per run. */
export function mountPrivilegedAccessMock(
  router: BackendRouter,
  runs: MockRunManager,
  options: PrivilegedAccessMockOptions = {},
): void {
  const stateByRun = new Map<string, PamState>();
  const stateFor = (runId: string): PamState => {
    const existing = stateByRun.get(runId);
    if (existing) return existing;
    const created = new PamState();
    stateByRun.set(runId, created);
    return created;
  };

  // A refused token is answered in the contract's problem format (SIM-MCK-04).
  const unauthenticatedReply = {
    contentType: "application/problem+json",
    body: { type: "unauthorised", title: "The mock token was refused", status: 401 },
  };
  router.register("/pam", createRouteHandler({ runs, stateFor, checks: loadContractChecks(PAM_CONTRACT_PATH), clock: options.clock }), unauthenticatedReply);
}
