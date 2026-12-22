// Names the scenario engine uses everywhere, spelled as in specs/043-scenario-engine-and-simulation/data-model.md "Fixed values".
import type { EventType } from "../shared/engine-event";

export type { EventType };

export type TimingMode = "live" | "fast" | "step";
export type TargetProfile = "local" | "test-only-target";
export type RunState = "ready" | "playing" | "waiting-for-trigger" | "finished" | "abandoned" | "stopped" | "reset";
export type RunResult = "pass" | "fail" | "incomplete";
export type EventOutcome = "played" | "target-not-present" | "target-refused" | "target-error" | "not-played";
export type ExpectationOutcome = "pass" | "fail" | "not-checked";
export type ExpectationKind =
  | "target_received" | "event_outcome" | "probe_result" | "direct_call_reply"
  | "capture_item_for" | "no_capture_item_for" | "siem_event";
export type ProbeResult = "pass" | "fail" | "incomplete";

export type RefusalRule =
  | "schema-violation" | "file-too-large" | "unknown-event-type" | "unknown-action" | "unknown-person"
  | "unknown-item" | "unknown-system" | "address-outside-simulation-domains" | "non-government-sender"
  | "mock-address-named" | "control-operation-named" | "invalid-time" | "invalid-reference"
  | "unknown-expectation-kind" | "environment-mode-refused";

/** One step of a scenario file. Which fields a step may hold depends on its event type (event-catalogue.ts). */
export interface ScenarioStep {
  id?: string;
  at: string;
  event: EventType;
  action?: string;
  from?: string;
  organiser?: string;
  user?: string;
  person?: string;
  responder?: string;
  approver?: string;
  to?: string[];
  attendees?: string[];
  item?: string;
  attachments?: string[];
  subject?: string;
  thread?: string;
  meeting?: string;
  request?: string;
  new_at?: string;
  host_side?: "client" | "government";
  closes_at?: string;
  scope?: string;
  reason?: string;
  minutes?: number;
  system?: string;
  fault?: string;
  job?: string;
  service?: string;
  /** F-009 CR-F009-05: the change id an `identity.change` step with action `planned` plays. */
  change?: string;
}

/** One kind key (for example `target_received`) plus optional `within_minutes` and `after_step`. */
export type Expectation = Record<string, unknown>;

export interface Scenario {
  scenario: string;
  mode: TimingMode;
  steps: ScenarioStep[];
  expect?: Expectation[];
  trace: string[];
}

export interface RunLogEntry {
  simulatedTime: string;
  realTime: string;
  stepIndex: number;
  eventType: EventType;
  action?: string;
  target: string;
  outcome: EventOutcome;
  reason?: string;
  requestIdentifier: string;
  personIds: string[];
  itemIds: string[];
}

export interface ExpectationResult {
  index: number;
  kind: ExpectationKind;
  expected: string;
  actual?: string;
  outcome: ExpectationOutcome;
  reason?: "checker-not-present" | "source-not-in-run" | "window-not-elapsed";
}

export interface RunReport {
  runId: string;
  scenario: string;
  scenarioId: string;
  timingMode: TimingMode;
  environmentMode: "simulated";
  targetProfile: TargetProfile;
  packVersion: string;
  startedAt: string;
  finishedAt: string;
  events: RunLogEntry[];
  expectations: ExpectationResult[];
  probe?: { result: ProbeResult; probeReportId: string };
  result: RunResult;
  marker: "SIMULATED DATA";
  evidenceLabel: "early warning, not evidence";
  trace: string[];
}

export interface RunStatus {
  runId: string;
  scenarioId: string;
  state: RunState;
  timingMode: TimingMode;
  environmentMode: "simulated";
  targetProfile: TargetProfile;
  packVersion: string;
  nextStepIndex: number;
  stepCount: number;
  played: RunLogEntry[];
}

/** A credential for a connector's own identity on one engine mock run. It works on that run only. */
export interface ConnectorGrant {
  systemId: string;
  runId: string;
  credential: string;
}

/** A scenario refused before anything plays. The message names the step and field and never repeats content (FR-003). */
export class ScenarioRefusal extends Error {
  public constructor(
    public readonly rule: RefusalRule,
    public readonly stepIndex: number | undefined,
    public readonly field: string | undefined,
    detail: string,
  ) {
    super(stepIndex === undefined ? detail : `Step ${stepIndex}${field ? `, field ${field}` : ""}: ${detail}`);
  }
}
