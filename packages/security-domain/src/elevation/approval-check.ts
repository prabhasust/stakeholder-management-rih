// The hub's own check of an approval it has read from the tool (FR-001, FR-003, FR-004, decisions D-APR, D-LAPSE, D-CLK).
// The hub does not trust the tool's check: even an approval the tool let through gives no access unless it passes here.
import type { HubApprovalRefusal } from "../ports";

const MILLISECONDS_PER_MINUTE = 60_000;

/** What the check needs to know about one approval. */
export interface ApprovalFacts {
  requesterId: string;
  approverId: string;
  /** The approver's group memberships as the tool reports them (P-10). */
  approverGroups: readonly string[];
  submittedAt: Date;
  requestedMinutes: number;
  /** The tool's own clock. Kept as evidence and never read by the check (D-CLK). */
  toolDecidedAt?: string;
}

export interface ApprovalGroups {
  /** Absent: nobody can approve (FR-003). */
  approverGroupId?: string;
  /** Absent: there is no support group to be a member of. */
  supportGroupId?: string;
}

export type ApprovalCheckResult = { ok: true } | { ok: false; refusal: HubApprovalRefusal };

/**
 * Passes only when the approver is in the approver group, is not in the support group, is not the requester,
 * and the approval arrived at `arrivedAt` (the hub's clock when it read the approval) with S <= A < S + M.
 * The first failing rule gives the code, in this order, so the same approval always gets the same code.
 */
export function checkApproval(facts: ApprovalFacts, groups: ApprovalGroups, arrivedAt: Date): ApprovalCheckResult {
  if (facts.approverId === facts.requesterId) return { ok: false, refusal: "approver_is_requester" };

  const inSupportGroup = groups.supportGroupId !== undefined && facts.approverGroups.includes(groups.supportGroupId);
  if (inSupportGroup) return { ok: false, refusal: "approver_in_support_group" };

  const inApproverGroup = groups.approverGroupId !== undefined && facts.approverGroups.includes(groups.approverGroupId);
  if (!inApproverGroup) return { ok: false, refusal: "approver_not_in_approver_group" };

  const arrived = arrivedAt.getTime();
  const lapsesAt = facts.submittedAt.getTime() + facts.requestedMinutes * MILLISECONDS_PER_MINUTE;
  // An arrival before submission cannot happen with one clock; it has no code of its own, so it takes the nearest one and fails closed.
  if (arrived < facts.submittedAt.getTime() || arrived >= lapsesAt) return { ok: false, refusal: "approval_after_lapse" };

  return { ok: true };
}

/** An approved elevation starts when the hub reads the approval and lasts the requested minutes (FR-004). */
export function elevationWindow(approvedAt: Date, requestedMinutes: number): { start: Date; end: Date } {
  return { start: approvedAt, end: new Date(approvedAt.getTime() + requestedMinutes * MILLISECONDS_PER_MINUTE) };
}
