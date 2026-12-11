// The messaging mock's stand-in for the Logic Apps request trigger (F-040 rule MSG-08).
import { randomUUID } from "node:crypto";

export const KNOWN_WORKFLOW_NAME = "srih-sim-event-relay";

export type TriggerOutcome =
  | { status: 202; runReference: string; duplicate: boolean }
  | { status: 404 };

/** The runs one mock run has started, by workflow and tracking id, so a repeated call starts nothing. */
export class WorkflowRuns {
  private readonly started = new Map<string, string>();

  public trigger(workflowName: string, trackingId: string): TriggerOutcome {
    if (workflowName !== KNOWN_WORKFLOW_NAME) return { status: 404 };
    const key = `${workflowName}/${trackingId}`;
    const first = this.started.get(key);
    if (first) return { status: 202, runReference: first, duplicate: true };
    const runReference = `SIMRUN${randomUUID().replaceAll("-", "")}`;
    this.started.set(key, runReference);
    return { status: 202, runReference, duplicate: false };
  }

  public count(): number {
    return this.started.size;
  }

  public clear(): void {
    this.started.clear();
  }
}
