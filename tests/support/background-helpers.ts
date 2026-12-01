// Small helpers for the US2 and US3 tests. Test code only.
import type { WorkItem } from "../../services/background/src/domain/job";
import type { RunHistoryEntry } from "../../services/background/src/domain/run-history";
import type { SyntheticItemSpec } from "../../services/background/src/main";
import type { FlowsMockHarness } from "./flows-mock-harness";
import type { ServiceHarness } from "./background-harness";

export const JOB_ID = "synthetic-test-job";
export const START_PATH = `/v1/jobs/${JOB_ID}/runs`;

/** The same item keys on every run, so a later run meets the items an earlier run left (idempotency by itemRef). */
export function fixedItems(count: number): () => SyntheticItemSpec[] {
  return () => Array.from({ length: count }, (_, index) => ({ itemKey: `item-${index + 1}` }));
}

/** How many flow runs the flows mock holds for one item reference (its client tracking id). */
export function flowRunsFor(flows: FlowsMockHarness, itemRef: string): number {
  const state = flows.mock.manager.stateFor(flows.runId);
  return (state?.listRuns("synthetic-reminder-flow", "MOCK-BACKGROUND-SERVICE-PERSONA", new Date()) ?? [])
    .filter((run) => run.clientTrackingId === itemRef).length;
}

export async function itemsOf(harness: ServiceHarness): Promise<WorkItem[]> {
  return harness.service.items.listForJob(JOB_ID);
}

export async function runsOf(harness: ServiceHarness): Promise<RunHistoryEntry[]> {
  return harness.service.history.listForJob(JOB_ID);
}

/** Starts a run by the scenario-engine bearer and waits for it to end. */
export async function runNow(harness: ServiceHarness): Promise<RunHistoryEntry> {
  const reply = await harness.call("POST", START_PATH, { bearer: harness.bearer.scenarioEngine });
  if (reply.status !== 202) throw new Error(`Manual start gave ${reply.status}`);
  await harness.service.idle();
  const [latest] = await runsOf(harness);
  return latest;
}

/** Runs one item into the held-aside state: the flows mock throttles, so the item still fails after its retries. */
export async function holdOneItemAside(harness: ServiceHarness): Promise<WorkItem> {
  harness.flows?.mock.manager.setFault(harness.flows.runId, "throttled");
  await runNow(harness);
  const held = (await itemsOf(harness)).find((item) => item.state === "held-aside");
  if (!held) throw new Error("No item was held aside");
  harness.flows?.mock.manager.setFault(harness.flows.runId, "none");
  return held;
}
