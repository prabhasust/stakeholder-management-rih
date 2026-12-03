// Who may start a job by hand, and who may read what (FR-002, D-Q2, D-B2, D-A09, BE-09, BE-21).
// The caller kind comes from the verified token only, never from the request body. Every refusal is audited,
// and an action that cannot be audited is refused: the policy fails closed when the audit log is down.
// F-006 (FR-025): a person's job action (manual trigger, send-back, discard) is decided by AccessDecisionSource from
// the token's groups and the access settings, not by the caller kind. Without that source a person is refused.
import type { CallerKind, TriggerRefusalReason, TriggerRule } from "./job";
import type { AccessDecisionSource, JobAction } from "./ports/access-decision-source";
import type { AuditLog, AuditRecordInput } from "./ports/audit-log";
import type { VerifiedCaller } from "./ports/caller-verifier";

/** Who may read jobs and run history. A hub-user may not (FR-004). */
export const RUN_HISTORY_READERS: readonly CallerKind[] = ["hub-administrator", "ust-support", "scenario-engine", "test-runner"];
/** Who may list held-aside items. Content needs an elevation as well (D-Q5). */
export const HELD_ASIDE_READERS: readonly CallerKind[] = ["hub-administrator", "ust-support"];

/** The non-person callers the simulation rule lets start a job; the client rule lets none (D-Q2). */
const SIMULATION_RULE_SYSTEM_STARTERS: readonly CallerKind[] = ["scenario-engine", "test-runner"];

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
  public constructor(private readonly deps: { rule: TriggerRule; audit: AuditLog; access?: AccessDecisionSource }) {}

  /** F-006's decision for a person's job action. A caller with no user id, or no decision source, is refused. */
  public async mayTakeJobAction(caller: VerifiedCaller, jobAction: JobAction): Promise<boolean> {
    if (!this.deps.access || caller.userId === undefined) return false;
    return (await this.deps.access.mayTakeJobAction(caller.groups, caller.userId, jobAction)).allowed;
  }

  public get rule(): TriggerRule {
    return this.deps.rule;
  }

  /** Decides a manual start. A refusal is audited here; a use is audited by `recordUse` once the start is certain. */
  public async decideManualStart(caller: VerifiedCaller, jobId: string): Promise<StartDecision> {
    const reason = await this.refusalReason(caller);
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

  private async refusalReason(caller: VerifiedCaller): Promise<TriggerRefusalReason | undefined> {
    if (caller.callerKind === "unauthenticated") return "unauthenticated";
    // A scenario-engine or test-runner is not a person: the simulation rule lets it start a job, the client rule never.
    if (caller.callerKind === "scenario-engine" || caller.callerKind === "test-runner") {
      return this.deps.rule === "simulation" && SIMULATION_RULE_SYSTEM_STARTERS.includes(caller.callerKind) ? undefined : "caller-kind-not-allowed";
    }
    // A person may start a job only if F-006's decision says so, whatever caller kind the token gave.
    return (await this.mayTakeJobAction(caller, "manual-trigger")) ? undefined : "not-hub-administrator";
  }
}
