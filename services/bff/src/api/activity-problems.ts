// F-035 T011 (FR-025; data-model.md section 6): the activity doors' refusal reasons and the F-006 problem each is answered
// with, beside F-025's relationship-problems.ts. A reason is for tests and the log only: the reply carries the problem
// type and, for a 400 or 409, the field at fault (BE-12; F-006's Problem has no `reason` property). F-035 adds no problem type.
// A record the caller may not open and one that does not exist give the same body, so a refusal never says which it was.
import type { DoorProblem } from "./record-door-problems";

const REFUSAL_PROBLEMS = {
  record_not_found: { kind: "not_found" },
  item_not_found: { kind: "not_found" },
  not_followable: { kind: "bad_request", field: "kind" },
  colleague_count: { kind: "bad_request", field: "colleagues" },
  not_a_colleague: { kind: "bad_request", field: "colleagues" },
  own_item: { kind: "bad_request", field: "item" },
  not_allowed: { kind: "not_allowed" },
  key_reused: { kind: "conflict", field: "Idempotency-Key" },
} as const satisfies Record<string, DoorProblem>;

export type ActivityRefusal = keyof typeof REFUSAL_PROBLEMS;
export const ACTIVITY_REFUSALS = Object.keys(REFUSAL_PROBLEMS) as ActivityRefusal[];

/** The problem for one reason. A copy, so a door cannot change the table. */
export function problemOfActivityRefusal(reason: ActivityRefusal): DoorProblem {
  return { ...REFUSAL_PROBLEMS[reason] };
}
