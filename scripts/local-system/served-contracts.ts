// The contracts the started system serves, and the ones it does not, each with its reason (F-013 FR-003, FR-030).
// One list read by three checks: the guard (every contract under specs/ is here), the record door convention check
// (every served backend contract follows RDC-01 to RDC-12) and the door inventory (every operation of every served
// contract answers when the system is started). Adding a contract to specs/ without adding it here fails the guard.

/** The started part that answers a contract's operations. */
export type ServingPart = "backend" | "background-service";

export interface ServedContract {
  /** Path from the repository root. */
  path: string;
  servedBy: ServingPart;
  /** The feature that owns the contract. */
  feature: string;
}

export interface ExcludedContract {
  path: string;
  /** Why the started system does not serve it, in plain words. */
  reason: string;
}

export const SERVED_CONTRACTS: readonly ServedContract[] = [
  { path: "specs/004-sign-in-with-entra/contracts/bff-auth.openapi.yaml", servedBy: "backend", feature: "F-004" },
  { path: "specs/006-access-model/contracts/access-bff.openapi.yaml", servedBy: "backend", feature: "F-006" },
  { path: "specs/010-web-app-shell/contracts/bff-me.openapi.yaml", servedBy: "backend", feature: "F-010" },
  { path: "specs/012-background-service-and-scheduled/contracts/job-control.openapi.yaml", servedBy: "background-service", feature: "F-012" },
];

// Mock contracts describe a stand-in that the start runs, not a door of the hub; vendor contracts describe the other
// system's interface, which a connector calls and the hub never serves.
export const EXCLUDED_CONTRACTS: readonly ExcludedContract[] = [
  { path: "specs/002-connector-framework-and-mock/contracts/mock-control.openapi.yaml", reason: "Mock contract: the mock control interface every mock offers to tests, not a hub door." },
  { path: "specs/004-sign-in-with-entra/contracts/identity-mock.openapi.yaml", reason: "Mock contract: the identity mock stands in for Microsoft Entra ID." },
  { path: "specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml", reason: "Vendor interface: the Dataverse Web API slice that the record store connector calls." },
  { path: "specs/006-access-model/contracts/record-store-access.openapi.yaml", reason: "Vendor interface: F-006's overlay on the Dataverse Web API slice, called by the connector." },
  { path: "specs/007-document-store-connector/contracts/document-store-graph.openapi.yaml", reason: "Vendor interface: the Microsoft Graph slice that the document store connector calls." },
  { path: "specs/008-audit-labels-security-monitoring/contracts/audit-labels-mock.openapi.yaml", reason: "Mock contract: stands in for the audit and labels service." },
  // F-013 T013 mounts the elevation routes and moves this contract to the served list.
  { path: "specs/008-audit-labels-security-monitoring/contracts/elevation-api.openapi.yaml", reason: "Not mounted on the backend yet; F-013 task T013 mounts it and lists it as served." },
  { path: "specs/008-audit-labels-security-monitoring/contracts/privileged-access-mock.openapi.yaml", reason: "Mock contract: stands in for the privileged access tool." },
  { path: "specs/008-audit-labels-security-monitoring/contracts/security-monitoring-mock.openapi.yaml", reason: "Mock contract: stands in for the security monitoring service." },
  { path: "specs/008-audit-labels-security-monitoring/contracts/seedless-mock-runs.openapi.yaml", reason: "Mock contract: the run control of the seedless mocks." },
  { path: "specs/012-background-service-and-scheduled/contracts/power-automate-flows.openapi.yaml", reason: "Vendor interface: the Power Automate flows that the CON-09 connector calls." },
  // F-013 task T019 wires the three read doors and moves this contract to the served list.
  { path: "specs/013-record-screens-framework/contracts/records-bff.openapi.yaml", reason: "Routes not wired yet; F-013 task T019 wires them and lists it as served." },
  { path: "specs/043-scenario-engine-and-simulation/contracts/direct-call-proxy.openapi.yaml", reason: "Simulation part: the direct-call proxy used in simulated mode only, not a hub door." },
  { path: "specs/043-scenario-engine-and-simulation/contracts/mock-control-extensions.openapi.yaml", reason: "Mock contract: F-043's extensions to the mock control interface." },
  { path: "specs/043-scenario-engine-and-simulation/contracts/scenario-engine.openapi.yaml", reason: "Simulation part: the scenario engine that plays test scenarios, not a hub door." },
];
