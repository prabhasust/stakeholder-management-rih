// F-025 T051 (FR-006, FR-007, FR-017; data-model.md section 4): the assessments of one stakeholder as the person or
// organisation page shows them: relationship status, the latest assessment, the history (newest first, 200 at most), the
// trend (oldest first) and whether the caller may record a new one. A caller without the column profile gets
// `assessmentAccess: false`, no value and the names of the fields kept from them, and no assessment is read for them.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { decideAction } from "../../../../packages/access-model";
import { factsOf, withStakeholderOwners } from "../access/record-facts";
import { assignmentsOf, hubUserNamesOf } from "../register/register-facts";
import type { RegisterReader } from "../register/register-reads";
import type { ReadResult } from "../register/visible-organisation";
import { holdsAssessmentProfile } from "./assessment-rules";
import { assessmentsNewestFirst } from "./latest-assessment";
import { ASSESSMENT_FIELDS } from "./relationship-reads";
import { stampOf } from "./relationship-status";
import type { Sensitivity } from "./stakeholder-set";

/** The fields a caller without the profile is kept from, in the contract's names. */
export const MASKED_FIELD_NAMES = ["relationshipStatus", "sentiment", "power", "proximity", "interest", "urgency", "comment", "priorityScore"];

const HISTORY_LIMIT = 200;
/** 300 rows is enough to know that there are more than 200 (three pages of 100). */
const PAGES_FOR_HISTORY = 3;

const text = (value: unknown): string => (typeof value === "string" ? value : "");
const sensitivityOf = (value: unknown): Sensitivity => (value === "sensitive" || value === "restricted" ? value : "general");

/** The stakeholder as the contract's StakeholderRef, from its stored row. */
export function stakeholderRefOf(kind: "person" | "organisation", row: StoredRecord) {
  const name = kind === "person"
    ? text(row.fullName) || [text(row.givenName), text(row.familyName)].filter(Boolean).join(" ")
    : text(row.name);
  return { kind, id: row.id, name, sensitivity: sensitivityOf(row.sensitivity) };
}

/** What a caller who may not see assessments is given for a stakeholder. */
export function maskedAssessmentsView(stakeholder: ReturnType<typeof stakeholderRefOf>) {
  return {
    stakeholder, assessmentAccess: false, relationshipStatus: null, latest: null, history: [], trend: [],
    historyComplete: true, canRecord: false, maskedFields: MASKED_FIELD_NAMES,
  };
}

/**
 * The stakeholder row fields a page needs: its name, scope, level and state, for the view and for the `create` decision.
 * A person and an organisation name themselves with different fields, and the store refuses a field its table lacks.
 */
export const stakeholderPageFields = (kind: "person" | "organisation"): string[] =>
  [...(kind === "person" ? ["fullName", "givenName", "familyName"] : ["name"]), "scope", "sensitivity", "state"];

export async function assessmentsViewOf(reader: RegisterReader, kind: "person" | "organisation", row: StoredRecord, now: Date): Promise<ReadResult<unknown>> {
  const stakeholder = stakeholderRefOf(kind, row);
  const user = await reader.user();
  if (!holdsAssessmentProfile(user)) return { ok: true, value: maskedAssessmentsView(stakeholder) };

  const read = await reader.listAll("assessment", { where: { stakeholder: row.id }, fields: ASSESSMENT_FIELDS }, PAGES_FOR_HISTORY);
  if (!read.ok) return read;
  const newestFirst = assessmentsNewestFirst(read.value.rows.map((one) => ({ ...stampOf(one), row: one }))).map((one) => one.row);
  const shown = newestFirst.slice(0, HISTORY_LIMIT);
  const names = await hubUserNamesOf(reader, [...new Set(shown.map((one) => text(one.assessedBy)).filter(Boolean))]);
  if (!names.ok) return names;
  const entryOf = (one: StoredRecord) => ({
    id: one.id, relationshipStatus: one.statusRating, sentiment: one.sentiment ?? null, power: one.power, proximity: one.proximity,
    interest: one.interest, urgency: one.urgency, comment: one.comment ?? null, assessedBy: names.value(text(one.assessedBy)), assessedOn: one.assessedOn,
  });

  const assignments = await assignmentsOf(reader, [row.id]);
  if (!assignments.ok) return assignments;
  const facts = withStakeholderOwners(factsOf("assessment", { scope: row.scope, sensitivity: row.sensitivity }), assignments.value.get(row.id) ?? [], now);
  const canRecord = row.state !== "archived" && decideAction(user, "create", facts).allowed;

  return {
    ok: true,
    value: {
      stakeholder, assessmentAccess: true,
      relationshipStatus: shown[0]?.statusRating ?? "not-assessed",
      latest: shown[0] === undefined ? null : entryOf(shown[0]),
      history: shown.map(entryOf),
      trend: [...shown].reverse().map((one) => ({ assessedOn: one.assessedOn, relationshipStatus: one.statusRating })),
      historyComplete: read.value.complete && newestFirst.length <= HISTORY_LIMIT,
      canRecord, maskedFields: [],
    },
  };
}
