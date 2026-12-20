// Held-aside items: hold aside with one support alert, and what a hub administrator may do with them afterwards
// (FR-005, D-Q5, D-B2, DEC-F012-05, BE-21, NFR-SEC-A05).
// A held-aside item keeps its content, scope and sensitivity and is never deleted on its own (D-Q5).
// Every action is audited before it changes anything, and is refused when the audit log is down.
import { randomUUID } from "node:crypto";
import type { DiscardReasonCategory, FailureCategory, Job, StartedBy, WorkItem } from "./job";
import type { VerifiedCaller } from "./ports/caller-verifier";
import type { Clock } from "./ports/clock";
import type { ElevationCheck } from "./ports/elevation-check";
import type { RunHistoryStore } from "./ports/run-history-store";
import type { SupportAlertSink } from "./ports/support-alert-sink";
import type { WorkItemStore } from "./ports/work-item-store";
import type { RunHistoryEntry } from "./run-history";
import type { TriggerPolicy } from "./trigger-policy";

export const DISCARD_REASON_CATEGORIES: readonly DiscardReasonCategory[] = [
  "duplicate-of-another-item", "source-record-withdrawn", "source-data-unusable", "no-longer-needed", "other",
];
const FREE_TEXT_LIMIT = 500;

/**
 * Moves an item out of the run and raises one support alert for it. The alert holds ids and a category only (BE-20);
 * the item's id only for a job that asks for it.
 */
export async function holdAside(
  deps: { items: WorkItemStore; alerts: SupportAlertSink; clock: Clock },
  item: WorkItem,
  runId: string,
  category: FailureCategory,
  alertNamesItem = false,
): Promise<void> {
  const now = deps.clock.now().toISOString();
  await deps.items.put({
    ...item,
    state: "held-aside",
    attempts: item.attempts + 1,
    lastFailureCategory: category,
    heldAsideAt: now,
    heldAsideRunId: runId,
  });
  await deps.alerts.raise({
    alertId: randomUUID(), jobId: item.jobId, runId, occurredAt: now, failureCategory: category,
    ...(alertNamesItem ? { itemRef: item.itemRef } : {}),
  });
}

export type Refusal =
  | "unauthenticated" | "caller-kind-not-allowed" | "not-hub-administrator" | "elevation-required"
  | "not-found" | "item-not-held-aside" | "reason-required" | "run-active" | "invalid-input";

export type ActionResult<T> =
  | { ok: true; value: T }
  | { ok: false; refusal: Refusal; detail?: string; activeRunRef?: string };

export interface HeldAsideContent {
  itemRef: string;
  scope: string;
  sensitivity: string;
  dataClass: string;
  content: Record<string, unknown>;
}

/** The part of the job runner a send-back needs. A structural type, so this file does not import the runner that imports it. */
export interface RunStarter {
  getJob(jobId: string): Job | undefined;
  findActiveRun(jobId: string): Promise<RunHistoryEntry | undefined>;
  start(job: Job, trigger: { startedBy: StartedBy; auditRecordRef?: string }): Promise<{ entry: RunHistoryEntry }>;
}

export interface HeldAsideActionsDeps {
  items: WorkItemStore;
  history: RunHistoryStore;
  policy: TriggerPolicy;
  elevation: ElevationCheck;
  runner: RunStarter;
  clock: Clock;
}

export class HeldAsideActions {
  public constructor(private readonly deps: HeldAsideActionsDeps) {}

  /** Sets a held-aside item back to pending and starts a send-back run for its job. Hub administrator only. */
  public async sendBack(caller: VerifiedCaller, itemRef: string): Promise<ActionResult<RunHistoryEntry>> {
    const item = await this.deps.items.get(itemRef);
    const refused = await this.refuseNonAdministrator(caller, itemRef, item?.jobId, "send-back");
    if (refused) return refused;
    if (!item) return { ok: false, refusal: "not-found" };
    if (item.state !== "held-aside") return { ok: false, refusal: "item-not-held-aside" };
    const job = this.deps.runner.getJob(item.jobId);
    if (!job) return { ok: false, refusal: "not-found" };
    const active = await this.deps.runner.findActiveRun(item.jobId);
    if (active) return { ok: false, refusal: "run-active", activeRunRef: active.runId };

    const { auditRecordId } = await this.deps.policy.write({
      action: "held-aside.send-back", jobId: item.jobId, itemRef, callerKind: caller.callerKind, userId: caller.userId,
    });
    await job.onSentBack?.(item);
    await this.deps.items.put(this.pendingAgain(item));
    const started = await this.deps.runner.start(job, { startedBy: "send-back", auditRecordRef: auditRecordId });
    const action = { action: "send-back" as const, at: this.deps.clock.now().toISOString(), auditRecordRef: auditRecordId, itemRef };
    const entry = await this.deps.history.update(started.entry.runId, { heldAsideActions: [action] });
    return { ok: true, value: entry ?? started.entry };
  }

  /** Discards a held-aside item. A reason category is required; the free text goes to the audit record only. */
  public async discard(caller: VerifiedCaller, itemRef: string, input: Record<string, unknown>): Promise<ActionResult<WorkItem>> {
    const item = await this.deps.items.get(itemRef);
    const refused = await this.refuseNonAdministrator(caller, itemRef, item?.jobId, "discard");
    if (refused) return refused;
    if (!item) return { ok: false, refusal: "not-found" };
    if (item.state !== "held-aside") return { ok: false, refusal: "item-not-held-aside" };
    const unknownField = Object.keys(input).find((key) => key !== "reasonCategory" && key !== "reason");
    if (unknownField) return { ok: false, refusal: "invalid-input", detail: `Unknown field: ${unknownField}` };

    if (input.reasonCategory === undefined) return { ok: false, refusal: "reason-required" };
    if (!DISCARD_REASON_CATEGORIES.includes(input.reasonCategory as DiscardReasonCategory)) {
      return { ok: false, refusal: "invalid-input", detail: "reasonCategory is not one of the allowed categories" };
    }
    const freeText = input.reason;
    if (freeText !== undefined && (typeof freeText !== "string" || freeText.length < 1 || freeText.length > FREE_TEXT_LIMIT)) {
      return { ok: false, refusal: "invalid-input", detail: "reason must be text of 1 to 500 characters" };
    }
    const reasonCategory = input.reasonCategory as DiscardReasonCategory;

    const { auditRecordId } = await this.deps.policy.write({
      action: "held-aside.discard",
      jobId: item.jobId,
      itemRef,
      callerKind: caller.callerKind,
      userId: caller.userId,
      discardReasonCategory: reasonCategory,
      ...(freeText === undefined ? {} : { discardReason: freeText as string }),
    });
    await this.deps.runner.getJob(item.jobId)?.onDiscarded?.(item);
    const discarded: WorkItem = { ...item, state: "discarded", discarded: true };
    await this.deps.items.put(discarded);

    // The run history holds the category and the audit reference, never the free text or the person (DEC-F012-05).
    if (item.heldAsideRunId) {
      const run = await this.deps.history.get(item.heldAsideRunId);
      if (run) {
        const action = { action: "discard" as const, at: this.deps.clock.now().toISOString(), reasonCategory, auditRecordRef: auditRecordId, itemRef };
        await this.deps.history.update(run.runId, { heldAsideActions: [...(run.heldAsideActions ?? []), action] });
      }
    }
    return { ok: true, value: discarded };
  }

  /** Reads the content of a held-aside item. Needs an approved elevation as well as the right kind of caller (D-Q5). */
  public async readContent(caller: VerifiedCaller, itemRef: string, elevationRef: string | undefined): Promise<ActionResult<HeldAsideContent>> {
    const item = await this.deps.items.get(itemRef);
    const jobId = item?.jobId ?? "unknown";
    if (caller.callerKind === "unauthenticated") {
      await this.deps.policy.write({ action: "held-aside.content-refused", jobId, itemRef, callerKind: caller.callerKind, reasonCategory: "unauthenticated" });
      return { ok: false, refusal: "unauthenticated" };
    }
    if (caller.callerKind !== "hub-administrator" && caller.callerKind !== "ust-support") {
      await this.deps.policy.write({ action: "held-aside.content-refused", jobId, itemRef, callerKind: caller.callerKind, userId: caller.userId, reasonCategory: "caller-kind-not-allowed" });
      return { ok: false, refusal: "caller-kind-not-allowed" };
    }
    if (!elevationRef || !(await this.deps.elevation.isApproved(elevationRef, caller))) {
      await this.deps.policy.write({ action: "held-aside.content-refused", jobId, itemRef, callerKind: caller.callerKind, userId: caller.userId, reasonCategory: "elevation-required" });
      return { ok: false, refusal: "elevation-required" };
    }
    if (!item || item.state !== "held-aside") return { ok: false, refusal: "not-found" };

    await this.deps.policy.write({ action: "held-aside.content-read", jobId, itemRef, callerKind: caller.callerKind, userId: caller.userId, elevationRef });
    return { ok: true, value: { itemRef, scope: item.scope, sensitivity: item.sensitivity, dataClass: item.dataClass, content: item.content ?? {} } };
  }

  /** Audits and returns a refusal for any caller that is not a hub administrator. */
  private async refuseNonAdministrator(
    caller: VerifiedCaller, itemRef: string, jobId: string | undefined, jobAction: "send-back" | "discard",
  ): Promise<ActionResult<never> | undefined> {
    // F-006 (FR-025): the decision comes from the token's groups and the access settings, never from the caller kind.
    if (caller.callerKind !== "unauthenticated" && await this.deps.policy.mayTakeJobAction(caller, jobAction)) return undefined;
    const reason = caller.callerKind === "unauthenticated" ? "unauthenticated" : "not-hub-administrator";
    await this.deps.policy.write({
      action: "held-aside.action-refused", jobId: jobId ?? "unknown", itemRef, callerKind: caller.callerKind, userId: caller.userId, reasonCategory: reason,
    });
    return { ok: false, refusal: reason };
  }

  private pendingAgain(item: WorkItem): WorkItem {
    const { heldAsideAt, heldAsideRunId, ...rest } = item;
    void heldAsideAt;
    void heldAsideRunId;
    return { ...rest, state: "pending" };
  }
}
