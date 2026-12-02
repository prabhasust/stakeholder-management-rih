// The list of connectors and mocks the shared conformance tests run against (T038 to T040).
//
// Each test file loops over `conformanceTargets`. A target is added to the list by the task that builds it:
//   T061 adds `security-monitoring`, T085 adds `privileged-access`, T096 adds `audit-labels`.
// Until then the list holds only what exists, so `npm test` stays usable. The tests do not skip anything:
// every target on the list is held to every assertion, and a new target gets them all the day it is added.
//
// To add a target, write one `registerTarget(...)` entry: the facts are already below, so an entry only
// supplies the three hooks that touch real code (mount the mock, build the connector, read the mock's state).
import type { Clock, SecurityEventOutbox, SecurityMonitoringPort } from "../../packages/security-domain/src/ports";
import type { BackendRouter } from "../../mocks/shared/backend-router";
import type { MockRunManager } from "../../mocks/shared/run-manager";
import type { ConnectorDiagnostic } from "../../connectors/shared/request-context";
import type { ConnectorEnvironment, ConnectorMode } from "../../connectors/shared/types";
import { auditLabelsHooks } from "./audit-labels-target";
import { privilegedAccessHooks } from "./privileged-access-target";
import { securityMonitoringDispatchHooks, securityMonitoringHooks } from "./security-monitoring-target";

export type ConnectorName = "audit-labels" | "security-monitoring" | "privileged-access";

/** What a plan document already says about each connector and its mock (the Source column names where). */
export interface TargetFacts {
  name: ConnectorName;
  catalogueId: "CON-12" | "CON-13" | "CON-14";
  /** The mock's folder name and the `mock` field of its status page (mock-specifications.md). */
  mockBackend: "sys-010" | "sys-011" | "sys-012";
  /** SYS-010 has a seed; SYS-011 and SYS-012 start empty (seedless run, FR-034). */
  seedName: string | undefined;
  /** Added to the mock run address to make the connector's address setting (the `servers` block of each contract). */
  addressSuffix: string;
  /** Mock paths below the run address (the three mock contracts). `resetPath` is absent for SYS-010: it resets with the run. */
  statusPath: string;
  receivedFieldsPath: string;
  resetPath: string | undefined;
  /** The port's operations, which `capabilities()` must list (connector-specifications.md section 2). */
  expectedOperations: readonly string[];
  /** Only CON-12 has a sandbox (connector-specifications.md section 8). */
  hasSandbox: boolean;
}

export const targetFacts: Record<ConnectorName, TargetFacts> = {
  "audit-labels": {
    name: "audit-labels",
    catalogueId: "CON-12",
    mockBackend: "sys-010",
    seedName: "sys-010",
    addressSuffix: "/m365",
    statusPath: "/m365/status",
    receivedFieldsPath: "/m365/received-fields",
    resetPath: undefined,
    expectedOperations: ["readAuditEvents", "listSensitivityLabels", "listRetentionLabels", "applyLabels", "readLabels"],
    hasSandbox: true,
  },
  "security-monitoring": {
    name: "security-monitoring",
    catalogueId: "CON-13",
    mockBackend: "sys-011",
    seedName: undefined,
    addressSuffix: "",
    statusPath: "/siem/status",
    receivedFieldsPath: "/siem/received-fields",
    resetPath: "/siem/reset",
    expectedOperations: ["sendEvents"],
    hasSandbox: false,
  },
  "privileged-access": {
    name: "privileged-access",
    catalogueId: "CON-14",
    mockBackend: "sys-012",
    seedName: undefined,
    addressSuffix: "",
    statusPath: "/pam/status",
    receivedFieldsPath: "/pam/received-fields",
    resetPath: "/pam/reset",
    expectedOperations: ["createRequest", "readRequest", "listChangedAfter", "endElevation", "listRefusedApprovalAttempts"],
    hasSandbox: false,
  },
};

/** The limits a test gives a connector. `processingLocation` is text so a test can name a place outside Australia. */
export interface ConformanceLimits {
  timeoutMilliseconds: number;
  retryLimit: number;
  backOffMilliseconds: number;
  circuitBreakerOpenMilliseconds: number;
  processingLocation: string;
  /** CON-12 only: the monthly cap on metered label calls (OD-3 decision 4). Other connectors ignore it. */
  monthlyLabelCallCap?: number;
}

/** The connector's settings, as a test sets them. Building the connector must refuse a setting that is not allowed. */
export interface ConformanceConnectorOptions {
  /** The connector's address setting: the mock run address plus the target's `addressSuffix`. */
  address: string;
  /** The run's mock credential. */
  bearer: string;
  environment: ConnectorEnvironment;
  mode: ConnectorMode;
  limits: ConformanceLimits;
  /** The connector reads time only from here, so a test can move the 30-second breaker period. */
  clock: Clock;
}

export interface SampleOptions {
  /** Sent as the request identifier of the call, so a test can look for it in the mock's request log. */
  requestIdentifier?: string;
  /** Extra fields a caller tries to send. The connector must drop any whose class the target may not receive. */
  extraFields?: Record<string, string>;
}

/** What one sample call moved, as the caller sees it. */
export interface SampleOutcome {
  /** The item identifiers the sample call set out to move. The same for every call. */
  sentItemIds: string[];
  /** For a read: the ids returned. For a write: the ids the target now holds. One entry per item, never twice. */
  takenItemIds: string[];
}

/** The small interface every connector offers (SIM-CON-04), plus one sample call and the connector's own log. */
export interface ConformanceConnector {
  health(): Promise<{ ok: boolean; mode: ConnectorMode }>;
  capabilities(): readonly string[];
  /** One representative call of the connector's own port. Throws an object with a shared `category` on failure. */
  exerciseSample(options?: SampleOptions): Promise<SampleOutcome>;
  /** Payload-free record of each call, newest last (CF-11). */
  diagnostics(): readonly ConnectorDiagnostic[];
}

export interface TargetHooks {
  /** Registers the mock's routes on the mock server's router. The mock reads its run's fault mode and clock from `runs`. */
  mountMock(router: BackendRouter, runs: MockRunManager): void;
  /** Builds the connector from its settings. Throws when the settings are refused (live in simulation, location not Australia). */
  createConnector(options: ConformanceConnectorOptions): ConformanceConnector;
  /**
   * What the mock holds that one sample call changes (events received, requests made, labels applied),
   * read straight from the mock's own routes with the run's credential. Compared before and after a reset.
   */
  readMockState(run: { runAddress: string; bearer: string }): Promise<unknown>;
}

export type ConformanceTarget = TargetFacts & TargetHooks;

export function registerTarget(name: ConnectorName, hooks: TargetHooks): ConformanceTarget {
  return { ...targetFacts[name], ...hooks };
}

/** The three targets, one for each connector this feature builds. */
export const conformanceTargets: ConformanceTarget[] = [
  registerTarget("audit-labels", auditLabelsHooks),
  registerTarget("security-monitoring", securityMonitoringHooks),
  registerTarget("privileged-access", privilegedAccessHooks),
];

/**
 * What the dispatch test (T046) needs from the monitoring connector and the dispatch job. T061 supplies it
 * together with the `security-monitoring` target. Until then that test runs only its domain-level outbox rules.
 */
export interface DispatchHooks {
  /** The connector's own port, built from the same settings as `createConnector`. */
  createPort(options: ConformanceConnectorOptions): SecurityMonitoringPort;
  /** Runs the dispatch job once: list the due outbox entries, send them, record what happened. */
  runDispatchOnce(deps: { outbox: SecurityEventOutbox; port: SecurityMonitoringPort; clock: Clock }): Promise<void>;
}

export const securityMonitoringDispatch: DispatchHooks | undefined = securityMonitoringDispatchHooks;
