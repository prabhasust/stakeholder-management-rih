// The `portal-submission-read` job (contracts/connector-ports.md; F-039 FR-007, FR-008, FR-014, FR-018): one read of the
// consultation submissions from an existing Power Pages site, through CON-21 as the service. It has no schedule: only
// the `test-runner` trigger or the job-control route starts it (FR-007, Q5). It keeps the identifiers it has handed on,
// in memory (DEC-F039-07), and the counts of its last run. It keeps no submission content.
import type { HandedOnSubmissions, PortalSubmissionsPort } from "../../../../connectors/power-pages/port";
import type { FailureCategory, ItemOutcome, Job, JobRunContext, WorkItem } from "../domain/job";

export const PORTAL_SUBMISSION_READ_JOB_ID = "portal-submission-read";

/**
 * The job's own record of the run: counts only, never a name or a text. `refusedBecause` is the connector's reason when it
 * made no call (for example `location_not_approved`); F-012's run history has no field for it, so it is kept here.
 */
export interface PortalReadRunResult {
  handedOn: number;
  rejected: number;
  duplicatesSkipped: number;
  interruptedBy: string | null;
  refusedBecause?: string;
}

export interface PortalSubmissionReadDeps {
  portal: PortalSubmissionsPort;
  handedOn: HandedOnSubmissions;
}

export type PortalSubmissionReadJob = Job & {
  /** The counts of the run that ended last, or nothing before any run. */
  lastResult(): PortalReadRunResult | undefined;
};

/** The adapter in this build: identifiers in memory, lost on restart. A hosted store is decided before any hosted run. */
export function createInMemoryHandedOnSubmissions(): HandedOnSubmissions {
  const ids = new Set<string>();
  return { has: (id) => ids.has(id), addAll: (more) => more.forEach((id) => ids.add(id)), count: () => ids.size };
}

/** A far-future first time with the longest step: the scheduler never finds this job due, so it never starts by itself. */
const NEVER_DUE = { anchor: "2999-12-31T00:00:00Z", everyMinutes: 10_080 };

export function createPortalSubmissionReadJob(deps: PortalSubmissionReadDeps): PortalSubmissionReadJob {
  let last: PortalReadRunResult | undefined;
  const itemOf = (context: JobRunContext): WorkItem => ({
    // One item for each run, named by the run's request identifier, so a run never finds an older run's item done.
    itemRef: `${PORTAL_SUBMISSION_READ_JOB_ID}:${context.requestIdentifier}`,
    jobId: PORTAL_SUBMISSION_READ_JOB_ID,
    state: "pending",
    // The identifiers handed on are general; the submissions themselves are not held here.
    scope: "hub-wide",
    sensitivity: "general",
    dataClass: "general",
    attempts: 0,
  });

  return {
    jobId: PORTAL_SUBMISSION_READ_JOB_ID,
    schedule: NEVER_DUE,
    connectors: ["CON-21"],
    identityByConnector: { "CON-21": "service" },
    collectItems: async (context) => [itemOf(context)],
    async handleItem(_item, context): Promise<ItemOutcome> {
      const read = await deps.portal.readNewSubmissions({ requestContext: { requestIdentifier: context.requestIdentifier } }, deps.handedOn);
      if (read.status === "failure") {
        last = { handedOn: 0, rejected: 0, duplicatesSkipped: 0, interruptedBy: null, ...(read.error.ruleId === undefined ? {} : { refusedBecause: read.error.ruleId }) };
        const category = read.error.category as FailureCategory;
        return { status: "failed", category, retries: read.retryCount, omittedFieldNames: [], refusedRecipientCount: 0 };
      }
      const { handedOn, rejected, duplicatesSkipped, interruptedBy } = read.value;
      last = { handedOn: handedOn.length, rejected: rejected.length, duplicatesSkipped, interruptedBy };
      // A read that stopped part way left the rest for the next run: the item waits, and nothing is dropped.
      if (interruptedBy !== null) return { status: "waiting", retries: read.retryCount, omittedFieldNames: [], refusedRecipientCount: 0 };
      return { status: "done", result: last, retries: read.retryCount, omittedFieldNames: [], refusedRecipientCount: 0 };
    },
    lastResult: () => (last === undefined ? undefined : { ...last }),
  };
}
