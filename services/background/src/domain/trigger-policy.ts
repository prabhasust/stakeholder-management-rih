// Who may start a job by hand, and who may read what (FR-002, D-Q2, D-B2, D-A09, BE-09, BE-21).
// The caller kind comes from the verified token only, never from the request body. Every refusal is audited,
// and an action that cannot be audited is refused: the policy fails closed when the audit log is down.
import type { CallerKind, TriggerRefusalReason, TriggerRule } from "./job";
import type { AuditLog, AuditRecordInput } from "./ports/audit-log";
import type { VerifiedCaller } from "./ports/caller-verifier";

/** Who may read jobs and run history. A hub-user may not (FR-004). */
export const RUN_HISTORY_READERS: readonly CallerKind[] = ["hub-administrator", "ust-support", "scenario-engine", "test-runner"];
/** Who may list held-aside items. Content needs an elevation as well (D-Q5). */
export const HELD_ASIDE_READERS: readonly CallerKind[] = ["hub-administrator", "ust-support"];

const SIMULATION_RULE_STARTERS: readonly CallerKind[] = ["scenario-engine", "test-runner", "hub-administrator"];
const CLIENT_RULE_STARTERS: readonly CallerKind[] = ["hub-administrator"];

/** Thrown when an audit record cannot be written; the action must then be refused with 503. */
export class AuditUnavailableError extends Error {
  public constructor() {
    super("The audit log is unavailable");
  }
}

export type StartDecision =
  | { allowed: true }
  | { allowed: false; status: 401 | 403; reason: TriggerRefusalReason; auditRecordRef: string };

export type ReadDecision = { allowed: true } | { allowed: false; status: 401 | 403 };

export class TriggerPolicy {
  public constructor(private readonly deps: { rule: TriggerRule; audit: AuditLog }) {}

  public get rule(): TriggerRule {
    return this.deps.rule;
  }

  /** Decides a manual start. A refusal is audited here; a use is audited by `recordUse` once the start is certain. */
  public async decideManualStart(caller: VerifiedCaller, jobId: string): Promise<StartDecision> {
    const reason = this.refusalReason(caller);
    if (!reason) return { allowed: true };
    const { auditRecordId } = await this.write({ action: "job.manual-trigger.refused", jobId, callerKind: caller.callerKind, userId: caller.userId, reasonCategory: reason });
    return { allowed: false, status: reason === "unauthenticated" ? 401 : 403, reason, auditRecordRef: auditRecordId };
  }

  /** Writes the audit record for a manual start that is going ahead. Returns its reference. */
  public async recordUse(caller: VerifiedCaller, jobId: string, runId: string): Promise<string> {
    const { auditRecordId } = await this.write({ action: "job.manual-trigger.used", jobId, runId, callerKind: caller.callerKind, userId: caller.userId });
    return auditRecordId;
  }

  /** Decides a read by caller kind. Reads are not audited. */
  public decideRead(caller: VerifiedCaller, allowedKinds: readonly CallerKind[]): ReadDecision {
    if (caller.callerKind === "unauthenticated") return { allowed: false, status: 401 };
    return allowedKinds.includes(caller.callerKind) ? { allowed: true } : { allowed: false, status: 403 };
  }

  /** Writes one audit record in this policy's rule. Rejects with AuditUnavailableError when the log is down. */
  public async write(record: Omit<AuditRecordInput, "triggerRule">): Promise<{ auditRecordId: string }> {
    try {
      return await this.deps.audit.write({ ...record, triggerRule: this.deps.rule });
    } catch {
      throw new AuditUnavailableError();
    }
  }

  private refusalReason(caller: VerifiedCaller): TriggerRefusalReason | undefined {
    if (caller.callerKind === "unauthenticated") return "unauthenticated";
    const starters = this.deps.rule === "client" ? CLIENT_RULE_STARTERS : SIMULATION_RULE_STARTERS;
    if (starters.includes(caller.callerKind)) return undefined;
    // A scenario-engine or test-runner is a kind the client rule never allows; a person without the role is not an administrator.
    return caller.callerKind === "scenario-engine" || caller.callerKind === "test-runner" ? "caller-kind-not-allowed" : "not-hub-administrator";
  }
}
