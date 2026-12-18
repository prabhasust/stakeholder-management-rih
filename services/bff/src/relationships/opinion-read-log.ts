// F-025 T031, T037 (FR-008, SC-006): the one access-log entry of a read that returns opinion fields. The same table is in
// implementation-notes.md and in `tests/system/relationship-access-log.test.ts`, which reads these names.
//
// | Door                                   | fieldNames                                              | recordCount                                  | Entry when                              |
// |----------------------------------------|---------------------------------------------------------|----------------------------------------------|-----------------------------------------|
// | getStakeholderAssessments              | the eight opinion fields of an assessment               | assessments returned (the history)           | the history is not empty                |
// | listPriority                           | power, interest, proximity, urgency, statusRating, priorityScore | rows listed (this page)             | at least one row                        |
// | getPriorityMap                         | the same six                                            | stakeholders placed                          | at least one                            |
// | getHeatMap                             | statusRating                                            | people counted in the cells returned         | at least one                            |
// | listHeatMapCell                        | statusRating                                            | the cell's total                             | at least one                            |
// | listNeedsAttention                     | statusRating                                            | items on this page with a status reason      | at least one such item                  |
// | listStakeholders (the list chip)       | statusRating                                            | cards showing a status                       | at least one such card                  |
//
// A caller without the column profile reads nothing, so none of them writes an entry. `status` in the task text is the
// canonical field `statusRating`. Each entry names the restricted records the request read (none in most), never a value.
import { loggedAsOpinionRead, type OpinionReadSummary } from "../access/access-logging-steps";
import type { RegisterDoorOutcome } from "../api/register-door-call";
import type { RegisterReader } from "../register/register-reads";

/** The eight opinion fields of an assessment (canonical model `x-data-class: opinion`). */
export const ASSESSMENT_OPINION_FIELDS = ["statusRating", "sentiment", "power", "proximity", "interest", "urgency", "priorityScore", "comment"] as const;
/** The fields the priority list and map read to place and order a stakeholder. */
export const PLACING_FIELDS = ["power", "interest", "proximity", "urgency", "statusRating", "priorityScore"] as const;
export const STATUS_ONLY_FIELDS = ["statusRating"] as const;

/** The count a reply's body gives the log, or undefined when the reply returned nothing derived from an opinion field. */
export type SummaryOf = (body: Record<string, unknown>) => OpinionReadSummary | undefined;

/**
 * Runs one read door and writes its one entry (see the table). An entry that cannot be written gives `log_unavailable` and
 * no content. `keepGenericEntry` keeps the older entry for restricted records when the reply holds no opinion field.
 */
export async function asOpinionRead(
  reader: RegisterReader, operation: string, door: () => Promise<RegisterDoorOutcome>, summaryOf: SummaryOf, keepGenericEntry = false,
): Promise<RegisterDoorOutcome> {
  const result = await loggedAsOpinionRead(
    reader.request, operation, door, (outcome) => outcome.kind === "ok",
    (outcome) => (outcome.kind === "ok" ? summaryOf(outcome.body as Record<string, unknown>) : undefined), keepGenericEntry,
  );
  return "kind" in result ? result : { kind: "problem", problem: { kind: "log_unavailable" } };
}

/** A summary of `count` things read through `fieldNames`, or undefined for none. */
export const summaryFor = (fieldNames: readonly string[], count: number): OpinionReadSummary | undefined => (count > 0 ? { fieldNames, count } : undefined);
