// The privileged access tool's own approval rules and its three extra fault modes (FR-003, FR-030, data-model.md section 5).
// This is the mock's copy of the rules. The hub keeps its own check and does not trust this one (D-APR);
// the fault mode `approval_check_off` exists to prove that.

export type PamFaultMode = "none" | "approval_never_arrives" | "removal_fails" | "approval_check_off";

export const PAM_FAULT_MODES: readonly PamFaultMode[] = ["none", "approval_never_arrives", "removal_fails", "approval_check_off"];

export function isPamFaultMode(value: unknown): value is PamFaultMode {
  return typeof value === "string" && (PAM_FAULT_MODES as readonly string[]).includes(value);
}

/** The codes the tool gives a refused approval; the hub spells its own refusals the same way. */
export type ToolRefusal =
  | "approver_in_support_group"
  | "approver_not_in_approver_group"
  | "approver_is_requester"
  | "approval_after_lapse";

export interface Groups {
  approverGroupId: string | undefined;
  approverMembers: readonly string[];
  supportGroupId: string | undefined;
  /** Everyone who is in the support group: the people set up as support staff and anyone added by an elevation. */
  supportMembers: readonly string[];
}

export interface ApprovalAttemptFacts {
  approverId: string;
  requesterId: string;
  submittedAt: Date;
  minutes: number;
  /** The mock's clock at the moment of the attempt. */
  at: Date;
}

/**
 * Why the tool refuses this approval, or undefined when it accepts it. The first failing rule gives the code:
 * the requester, then the support group, then the approver group, then the time window S <= at < S + M (D-LAPSE).
 */
export function approvalRefusal(facts: ApprovalAttemptFacts, groups: Groups): ToolRefusal | undefined {
  if (facts.approverId === facts.requesterId) return "approver_is_requester";
  if (groups.supportMembers.includes(facts.approverId)) return "approver_in_support_group";
  if (!groups.approverMembers.includes(facts.approverId)) return "approver_not_in_approver_group";

  const lapsesAt = facts.submittedAt.getTime() + facts.minutes * 60_000;
  if (facts.at.getTime() < facts.submittedAt.getTime() || facts.at.getTime() >= lapsesAt) return "approval_after_lapse";
  return undefined;
}

/** Only a member of the approver group may refuse a request (SIM 5.3). Switched off by `approval_check_off`. */
export function mayDeny(approverId: string, groups: Groups): boolean {
  return groups.approverMembers.includes(approverId);
}
