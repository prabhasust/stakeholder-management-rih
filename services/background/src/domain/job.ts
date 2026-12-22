// The words the background service uses, and the Job interface every business feature implements.
// Spelled as in specs/012-background-service-and-scheduled/data-model.md and the job-control contract.
// Domain code: no HTTP, connector or vendor import (BE-03, BE-04).

export type StartedBy = "schedule" | "manual" | "recovery" | "send-back";
export type RunOutcome = "running" | "succeeded" | "partial" | "failed" | "interrupted" | "refused" | "skipped-overlap";
export type ItemState = "pending" | "in-progress" | "done" | "held-aside" | "discarded";

/** The shared connector error categories (CF-08), spelled the same way as connectors/shared. */
export type FailureCategory =
  | "unauthorised" | "forbidden" | "not_found" | "conflict" | "throttled"
  | "unavailable" | "timeout" | "bad_data" | "duplicate"
  // F-006 added these two to the shared connector categories; kept here so the two lists stay the same.
  | "not_allowed" | "log_unavailable"
  // F-022 added `refused` (a business rule said no, a 409 with a reason); kept here so the two lists stay the same.
  | "refused"
  // F-032 added `outcome_unknown` (a send timed out after it may have reached its target, so it is held aside and
  // never sent again by itself); kept here so the two lists stay the same.
  | "outcome_unknown";

export type TriggerRule = "simulation" | "client";
export type CallerKind = "scenario-engine" | "test-runner" | "hub-administrator" | "hub-user" | "ust-support" | "unauthenticated";
export type VerifierKind = "mock-token" | "real";
export type TriggerRefusalReason = "unauthenticated" | "caller-kind-not-allowed" | "not-hub-administrator";
export type DiscardReasonCategory =
  | "duplicate-of-another-item" | "source-record-withdrawn" | "source-data-unusable" | "no-longer-needed" | "other";
export type DataClass = "public" | "general" | "general-personal" | "opinion" | "sensitive" | "restricted" | "security";
export type Sensitivity = "general" | "sensitive" | "restricted";

export type AuditAction =
  | "job.manual-trigger.used" | "job.manual-trigger.refused"
  | "held-aside.send-back" | "held-aside.discard" | "held-aside.action-refused"
  | "held-aside.content-read" | "held-aside.content-refused";

export interface Schedule {
  /** First scheduled time, ISO 8601 with zone. */
  anchor: string;
  /** Minutes between scheduled times, 1 to 10080. */
  everyMinutes: number;
}

export interface WorkItem {
  /** `<jobId>:<itemKey>`; also the idempotency key (R-04, BE-13). */
  itemRef: string;
  jobId: string;
  state: ItemState;
  /** Carried unchanged through every state (DC-01, FR-005). */
  scope: string;
  sensitivity: Sensitivity;
  dataClass: DataClass;
  attempts: number;
  lastFailureCategory?: FailureCategory;
  /** Recorded once; a second delivery of the same itemRef returns it (FR-006). */
  result?: unknown;
  /** A copy of a source record. Synthetic and in memory only in F-012 (DEC-F012-02, P20). */
  content?: Record<string, unknown>;
  /** Set when the item is held aside. */
  heldAsideAt?: string;
  heldAsideRunId?: string;
  discarded?: boolean;
}

/** The result of handling one item, as the job reports it to the runner. */
export type ItemOutcome =
  | { status: "done"; result: unknown; retries: number; omittedFieldNames: string[]; refusedRecipientCount: number }
  | { status: "failed"; category: FailureCategory; retries: number; omittedFieldNames: string[]; refusedRecipientCount: number }
  /** The circuit of a connector is open: the item waits and nothing is dropped. */
  | { status: "waiting"; retries: number; omittedFieldNames: string[]; refusedRecipientCount: number };

/** A credential the scenario engine gave a connector's own identity on one mock run; valid on that run only (F-037 ADR-F037-05). */
export interface RunGrant {
  systemId: string;
  runId: string;
  credential: string;
}

/**
 * What a simulated `tick` hands a run (F-045 CR-F045-08): the step's simulated time and the engine run's grants. A grant is a
 * credential: a job uses it to read, and writes it to no log, alert, result or stored row.
 */
export interface RunTriggerDetails {
  simulatedTime?: string;
  grants?: readonly RunGrant[];
}

export interface JobRunContext {
  /** One request identifier for the whole run, sent on every connector call (FR-004, BE-19). */
  requestIdentifier: string;
  /** The run's own id, for a job that raises a support alert itself (F-041, CR-F041-04). */
  runId: string;
  triggeringEventTime?: string;
  /** Set only when a tick started the run; a scheduled or manual run has none. */
  trigger?: RunTriggerDetails;
}

export interface Job {
  jobId: string;
  schedule: Schedule;
  /** `CON-…` ids the job may call; each is checked against FR-003 at start-up. */
  connectors: string[];
  /** Only connectors whose catalogue row says the service acts (FR-003). */
  identityByConnector: Record<string, "service">;
  /**
   * For a connector whose catalogue row says it acts as a signed-in user and lists one named service use (F-021: CON-08 and the
   * commitment reminder read): the words of that listing. The job is accepted only while the catalogue row still holds them.
   */
  listedServiceUseByConnector?: Record<string, string>;
  /** The items this job has to handle when it runs. */
  collectItems(context: JobRunContext): Promise<WorkItem[]>;
  /** Handles one item. Must be safe to repeat: the runner sends the same item again after a failure. */
  handleItem(item: WorkItem, context: JobRunContext): Promise<ItemOutcome>;
  /** True when this job accepts `triggeringEventTime` (the synthetic test job only in F-012). */
  acceptsTriggeringEventTime?: boolean;
  /** True when a support alert for a held-aside item of this job names the item: an id, never content (DEC-F041-17). */
  alertNamesItem?: boolean;
  /** Told after a send-back is audited and before the new run, so the job can set its own record pending again. */
  onSentBack?(item: WorkItem): Promise<void>;
  /** Told after a discard is audited, so the job can close its own record. */
  onDiscarded?(item: WorkItem): Promise<void>;
}

/** What the catalogue says about who a connector acts as, passed in at start-up. */
export type ActsAsLookup = (connectorId: string) => string | undefined;

/** The job declares the service identity for this connector, and the catalogue says the service acts (or lists the job's one named use). */
function actsAsService(job: Job, connectorId: string, catalogueRow: string): boolean {
  if (job.identityByConnector[connectorId] !== "service") return false;
  if (catalogueRow.startsWith("service")) return true;
  const listedUse = job.listedServiceUseByConnector?.[connectorId];
  return listedUse !== undefined && listedUse !== "" && catalogueRow.includes(listedUse);
}

/** Returns an explicit refusal for each connector a job may not use with the service identity (FR-003). */
export function findIdentityProblems(job: Job, actsAs: ActsAsLookup): string[] {
  const problems: string[] = [];
  for (const connectorId of job.connectors) {
    const catalogueRow = actsAs(connectorId);
    if (catalogueRow === undefined) {
      problems.push(`${connectorId} is not in the catalogue`);
    } else if (!actsAsService(job, connectorId, catalogueRow)) {
      problems.push(`${connectorId} cannot be used with the service identity (catalogue: ${catalogueRow})`);
    }
  }
  return problems;
}
