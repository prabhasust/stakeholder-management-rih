// Audit and labels mock (SYS-010, stands in for Microsoft 365 audit and Purview labels; serves CON-12). Test code only (NFR-INT-10).
// It copies the interface in a way that is early warning, not proof: it applies a copy of the contract's rules and of the
// access rule. Its state is built from the SYS-010 seed, so a seed made for another pack version is refused when the run starts.
import { readFileSync } from "node:fs";
import type { BackendRouter } from "../shared/backend-router";
import { loadContractChecks } from "../shared/contract-checks";
import type { MockRun, MockRunManager } from "../shared/run-manager";
import { loadLabelSettings, type LabelSettings } from "../../packages/security-domain/src/labels/label-mapping";
import { createRouteHandler } from "./routes";
import { AuditLabelsState } from "./state";

export const AUDIT_LABELS_CONTRACT_PATH = "specs/008-audit-labels-security-monitoring/contracts/audit-labels-mock.openapi.yaml";
/** The simulation's label lists: placeholders a person replaces with the tenant's own (decisions 2 and 6). */
export const SIMULATION_LABEL_SETTINGS_PATH = "infra/profiles/proposed/label-settings.simulation.json";

export interface AuditLabelsMockOptions {
  /** The configured label lists and the monthly call cap. The simulation's placeholder settings when not given. */
  labels?: LabelSettings;
}

/** Mounts the mock's routes under `/m365` on the mock server's router, with one state per run. */
export function mountAuditLabelsMock(
  router: BackendRouter,
  runs: MockRunManager,
  options: AuditLabelsMockOptions = {},
): void {
  const labels = options.labels ?? loadLabelSettings(JSON.parse(readFileSync(SIMULATION_LABEL_SETTINGS_PATH, "utf8")));
  const stateByRun = new Map<string, AuditLabelsState>();
  const stateFor = (run: MockRun): AuditLabelsState => {
    const existing = stateByRun.get(run.runId);
    if (existing) return existing;
    // T for this run is the moment its state is first needed; the seed's offsets are minutes from it.
    const created = new AuditLabelsState(run.seed, labels, run.time.now());
    stateByRun.set(run.runId, created);
    return created;
  };
  // A reset returns the run to its seed, so the next request builds the state again from it (SIM-MCK-06).
  runs.onReset((runId) => stateByRun.delete(runId));

  // A refused token is answered in the Graph error body, as every other reply of this mock is (SIM-M365-01, SIM-MCK-04).
  const unauthenticatedReply = {
    contentType: "application/json",
    body: { error: { code: "InvalidAuthenticationToken", message: "The mock token was refused" } },
  };
  router.register("/m365", createRouteHandler({ runs, stateFor, checks: loadContractChecks(AUDIT_LABELS_CONTRACT_PATH) }), unauthenticatedReply);
}
