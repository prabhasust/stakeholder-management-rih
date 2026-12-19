// F-031 T019 (FR-002, FR-003, FR-006, FR-010, FR-029; data-model.md section 10): the data quality and digest doors' refusal
// reasons and the F-006 problem each is answered with, beside F-035's activity-problems.ts. A reason is for tests and the
// log only: the reply carries the problem type and, for a 400, the field at fault (BE-12; F-006's Problem has no `reason`
// property). F-031 adds no problem type.
// - A record that is not one of the four stewarded types, an internal person for assign, and a missing id all give the
//   same 404 body, so a refusal never says which it was.
// - A named steward who left, has no role, cannot open the record or is unknown gets one 400 body (`steward_not_eligible`),
//   so nothing about the record or the person is told to the one who asked.
// - Two refusals carry a fixed sentence in place of the usual detail, so the screen can show its own words for them:
//   an archived record and a setting that cannot be read. The sentence holds no value and nothing the caller sent.
import type { DoorProblem } from "./record-door-problems";

/** The fixed sentences. The web app's words module holds the same two, and a test compares them. */
export const ARCHIVED_RECORD_DETAIL = "This record is archived, so it cannot be changed.";
export const SETTINGS_UNAVAILABLE_DETAIL = "Some data quality information is unavailable right now because a setting cannot be read.";

const REFUSAL_PROBLEMS = {
  steward_assign_not_allowed: { kind: "not_allowed" },
  steward_not_eligible: { kind: "bad_request", field: "steward" },
  recertify_not_allowed: { kind: "not_allowed" },
  archived_record: { kind: "not_allowed", detail: ARCHIVED_RECORD_DETAIL },
  not_stewarded_type: { kind: "not_found" },
  data_quality_not_allowed: { kind: "not_allowed" },
  digest_not_allowed: { kind: "not_allowed" },
  settings_unavailable: { kind: "unavailable", detail: SETTINGS_UNAVAILABLE_DETAIL },
  // The store's 412 for an If-Match that is out of date (two recertifications at once, A-11). The door sends it with
  // `conflictStatus: 412` (problem.ts); the body is the usual conflict body.
  store_changed_first: { kind: "conflict" },
  // F-014's reason, met when Change owner is used from a Data quality row on an internal person.
  directory_owned: { kind: "not_allowed" },
} as const satisfies Record<string, DoorProblem>;

export type DataQualityRefusal = keyof typeof REFUSAL_PROBLEMS;
export const DATA_QUALITY_REFUSALS = Object.keys(REFUSAL_PROBLEMS) as DataQualityRefusal[];

/** The problem for one reason. A copy, so a door cannot change the table. */
export function problemOfDataQualityRefusal(reason: DataQualityRefusal): DoorProblem {
  return { ...REFUSAL_PROBLEMS[reason] };
}
