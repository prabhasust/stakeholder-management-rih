// F-023 T022 (FR-024; data-model.md section 5): the risk register's refusal reasons and the F-006 problem each is
// answered with, beside F-014's register-problems.ts. A reason is for tests and logs only: the reply carries the
// problem type and, for a 400, the field at fault. F-023 adds no problem type.
import type { DoorProblem } from "./record-door-problems";

/** The problem for each reason. Where the field depends on the request, the door names it. */
const REFUSAL_PROBLEMS = {
  owner_cannot_own: { kind: "bad_request", field: "owner" },
  escalation_not_allowed: { kind: "not_allowed" },
  closed_cannot_escalate: { kind: "bad_request", field: "level" },
  escalated_cannot_close: { kind: "bad_request", field: "status" },
  escalated_cannot_archive: { kind: "bad_request", field: "state" },
  note_required: { kind: "bad_request", field: "note" },
  not_escalated: { kind: "bad_request", field: "escalated" },
  retired_value: { kind: "bad_request" },
  wrong_side_role: { kind: "bad_request", field: "role" },
  record_not_found: { kind: "bad_request" },
  not_on_this_risk: { kind: "not_found" },
  risk_archived: { kind: "bad_request", field: "state" },
  already_related: { kind: "bad_request" },
  matrix_invalid: { kind: "bad_request" },
  contact_not_hub_user: { kind: "bad_request", field: "contacts" },
} as const satisfies Record<string, DoorProblem>;

export type RiskRefusal = keyof typeof REFUSAL_PROBLEMS;
export const RISK_REFUSALS = Object.keys(REFUSAL_PROBLEMS) as RiskRefusal[];

export function problemOfRiskRefusal(reason: RiskRefusal, field?: string): DoorProblem {
  const problem: DoorProblem = REFUSAL_PROBLEMS[reason];
  return field === undefined ? { ...problem } : { ...problem, field };
}
