// Security monitoring mock (SYS-011, stands in for the client's tool; serves CON-13). Test code only (NFR-INT-10).
// It copies the interface in a way that is early warning, not proof: it applies a copy of the contract's rules.
// It has no seed and sends nothing to any other mock.
import type { BackendRouter } from "../shared/backend-router";
import type { MockRunManager } from "../shared/run-manager";
import { DEFAULT_EXPORT_THRESHOLD_ROWS } from "../../packages/security-domain/src/settings";
import { loadContractChecks } from "./contract-checks";
import { createRouteHandler } from "./routes";
import { MonitoringState } from "./state";

export interface SecurityMonitoringMockOptions {
  /** The `exportAlertThresholdRows` setting; the default is the one in the security settings. */
  exportAlertThresholdRows?: number;
}

/** Mounts the mock's routes under `/siem` on the mock server's router, with one state per run. */
export function mountSecurityMonitoringMock(
  router: BackendRouter,
  runs: MockRunManager,
  options: SecurityMonitoringMockOptions = {},
): void {
  const thresholdRows = options.exportAlertThresholdRows ?? DEFAULT_EXPORT_THRESHOLD_ROWS;
  const stateByRun = new Map<string, MonitoringState>();
  const stateFor = (runId: string): MonitoringState => {
    const existing = stateByRun.get(runId);
    if (existing) return existing;
    const created = new MonitoringState(thresholdRows);
    stateByRun.set(runId, created);
    return created;
  };

  // A refused token is answered in the contract's problem format (SIM-MCK-04).
  const unauthenticatedReply = {
    contentType: "application/problem+json",
    body: { type: "unauthorised", title: "The mock token was refused", status: 401 },
  };
  router.register("/siem", createRouteHandler({ runs, stateFor, checks: loadContractChecks() }), unauthenticatedReply);
}
