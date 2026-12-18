// F-025 T013 (FR-022; data-model.md section 5): the relationship doors' refusal reasons and the F-006 problem each is
// answered with, beside F-014's register-problems.ts and F-023's risk-problems.ts. A reason is for tests and the log
// only: the reply carries the problem type and, for a 400, the field at fault (BE-12; F-006's Problem has no `reason`
// property). F-025 adds no problem type. The two 403 reasons name no field, so a refusal never says which rule held.
import type { DoorProblem } from "./record-door-problems";

/** Where each reason's field comes from. */
type FieldRule =
  | { source: "none" }
  /** The reason always names this field. */
  | { source: "fixed"; field: string }
  /** The door names the field at fault (a score, the status, a setting key); without one the reply names none. */
  | { source: "door" }
  /** The reason names `field` unless the door names a more exact one (a weight's own key). */
  | { source: "default"; field: string };

const REFUSAL_RULES = {
  assessment_not_allowed: { kind: "not_allowed", field: { source: "none" } },
  assessments_are_kept: { kind: "not_allowed", field: { source: "none" } },
  out_of_range: { kind: "bad_request", field: { source: "door" } },
  not_on_scale: { kind: "bad_request", field: { source: "door" } },
  required: { kind: "bad_request", field: { source: "door" } },
  too_long: { kind: "bad_request", field: { source: "fixed", field: "comment" } },
  not_settable: { kind: "bad_request", field: { source: "door" } },
  weights_invalid: { kind: "bad_request", field: { source: "default", field: "weights" } },
  statuses_invalid: { kind: "bad_request", field: { source: "fixed", field: "statuses" } },
  days_invalid: { kind: "bad_request", field: { source: "fixed", field: "days" } },
  stakeholder_archived: { kind: "bad_request", field: { source: "fixed", field: "stakeholder" } },
} as const satisfies Record<string, { kind: DoorProblem["kind"]; field: FieldRule }>;

export type RelationshipRefusal = keyof typeof REFUSAL_RULES;
export const RELATIONSHIP_REFUSALS = Object.keys(REFUSAL_RULES) as RelationshipRefusal[];

/** The problem for one reason. `named` is the field the door found at fault, used only where the reason allows it. */
export function problemOfRelationshipRefusal(reason: RelationshipRefusal, named?: string): DoorProblem {
  const { kind, field } = REFUSAL_RULES[reason];
  const rule: FieldRule = field;
  if (rule.source === "fixed") return { kind, field: rule.field };
  if (rule.source === "default") return { kind, field: named ?? rule.field };
  if (rule.source === "door" && named !== undefined) return { kind, field: named };
  return { kind };
}
