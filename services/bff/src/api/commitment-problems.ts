// F-021 T016 (FR-034; data-model.md section 5): the commitment doors' refusal reasons and the F-006 problem each is
// answered with, beside F-023's risk-problems.ts. A reason is for tests and logs only: the reply carries the problem
// type and, for a 400, the field at fault. F-021 adds no problem type.
import type { DoorProblem } from "./record-door-problems";

/**
 * The problem for each reason. A reason with no field here (name_not_allowed, required, not_on_list, bad_date) gets the
 * field the request got wrong, which the door names.
 */
const REFUSAL_PROBLEMS = {
  owner_cannot_own: { kind: "bad_request", field: "owner" },
  record_not_found: { kind: "bad_request", field: "people" },
  wrong_side_role: { kind: "bad_request", field: "people" },
  retired_value: { kind: "bad_request", field: "people" },
  source_not_openable: { kind: "bad_request", field: "sourceInteraction" },
  never_deleted: { kind: "not_allowed" },
  already_removed: { kind: "bad_request", field: "state" },
  not_removed: { kind: "bad_request", field: "state" },
  name_not_allowed: { kind: "bad_request" },
  closure_note_required: { kind: "bad_request", field: "closureNote" },
  cancel_reason_required: { kind: "bad_request", field: "closureNote" },
  commitment_removed: { kind: "bad_request", field: "state" },
  not_on_this_commitment: { kind: "not_found" },
  required: { kind: "bad_request" },
  not_on_list: { kind: "bad_request" },
  bad_date: { kind: "bad_request" },
} as const satisfies Record<string, DoorProblem>;

export type CommitmentRefusal = keyof typeof REFUSAL_PROBLEMS;
export const COMMITMENT_REFUSALS = Object.keys(REFUSAL_PROBLEMS) as CommitmentRefusal[];

export function problemOfCommitmentRefusal(reason: CommitmentRefusal, field?: string): DoorProblem {
  const problem: DoorProblem = REFUSAL_PROBLEMS[reason];
  return field === undefined ? { ...problem } : { ...problem, field };
}
