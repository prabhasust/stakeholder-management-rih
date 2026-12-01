// The synthetic test job, the only job in F-012 (D-Q3). It starts the synthetic reminder flow through CON-09
// for each item, so every part of the service can be shown with no business content. It is the template
// the business features copy: they add a Job of their own and register it.
import type { DataClass, ItemOutcome, Job, JobRunContext, Schedule, WorkItem } from "../domain/job";
import type { FlowField, FlowRunner } from "../domain/ports/flow-runner";
import type { NotificationSink } from "../domain/ports/notification-sink";
import type { RecipientGuard } from "../domain/recipient-guard";

export const SYNTHETIC_JOB_ID = "synthetic-test-job";
export const SYNTHETIC_FLOW_NAME = "synthetic-reminder-flow";

/** One item the synthetic job is asked to handle. Synthetic values only. */
export interface SyntheticItemSpec {
  itemKey: string;
  /** Hub-user addresses to notify. The recipient guard decides who is told (FR-007). */
  recipients?: string[];
  /** Fields the job would like to send to the flow; the connector's data-class filter decides which leave (FR-008). */
  fields?: Record<string, FlowField>;
  dataClass?: DataClass;
}

export interface SyntheticTestJobDeps {
  schedule: Schedule;
  flowRunner: FlowRunner;
  notifications: NotificationSink;
  /** Every recipient goes through the guard before the notification port sees it (FR-007). */
  recipientGuard: RecipientGuard;
  /** The items for one run. The default gives three. */
  itemSource?: (context: JobRunContext) => SyntheticItemSpec[];
}

function threeItems(context: JobRunContext): SyntheticItemSpec[] {
  return [1, 2, 3].map((number) => ({ itemKey: `${context.requestIdentifier}-${number}` }));
}

export function createSyntheticTestJob(deps: SyntheticTestJobDeps): Job {
  const itemSource = deps.itemSource ?? threeItems;

  return {
    jobId: SYNTHETIC_JOB_ID,
    schedule: deps.schedule,
    connectors: ["CON-09"],
    identityByConnector: { "CON-09": "service" },
    acceptsTriggeringEventTime: true,

    async collectItems(context): Promise<WorkItem[]> {
      return itemSource(context).map((spec) => ({
        itemRef: `${SYNTHETIC_JOB_ID}:${spec.itemKey}`,
        jobId: SYNTHETIC_JOB_ID,
        state: "pending",
        scope: "synthetic:general",
        sensitivity: "general",
        dataClass: spec.dataClass ?? "general",
        attempts: 0,
        content: { recipients: spec.recipients ?? [], fields: spec.fields ?? {} },
      }));
    },

    async handleItem(item, context): Promise<ItemOutcome> {
      const content = (item.content ?? {}) as { fields?: Record<string, FlowField>; recipients?: string[] };
      // The item reference is the idempotency key: a repeated start finds the run it already made (BE-13).
      const started = await deps.flowRunner.startFlow(SYNTHETIC_FLOW_NAME, item.itemRef, {
        requestIdentifier: context.requestIdentifier,
        fields: content.fields,
      });
      if (started.status === "failure") {
        const { category } = started.error;
        const counts = { retries: started.retryCount, omittedFieldNames: started.error.omittedFieldNames ?? [], refusedRecipientCount: 0 };
        // With the circuit open the backend is down: the item waits and nothing is dropped (IA-10).
        const waiting = (category === "unavailable" || category === "timeout") && deps.flowRunner.circuitState() === "open";
        return waiting ? { status: "waiting", ...counts } : { status: "failed", category, ...counts };
      }
      // Tell hub users only. Who was refused is not kept anywhere; only how many (D-B1).
      const { allowed, refusedCount } = await deps.recipientGuard.check(content.recipients ?? []);
      if (allowed.length > 0) await deps.notifications.deliver({ text: "Synthetic reminder", recipients: allowed });
      return {
        status: "done",
        result: { runName: started.value.run.runName, status: started.value.run.status },
        retries: started.retryCount,
        omittedFieldNames: started.value.omittedFieldNames,
        refusedRecipientCount: refusedCount,
      };
    },
  };
}
