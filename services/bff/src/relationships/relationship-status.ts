// F-025 T036 (FR-006, FR-017, FR-018): the relationship status of one or many stakeholders, always taken from the latest
// assessment (latest-assessment.ts) and never stored on the stakeholder. A stakeholder with no assessment is
// `not-assessed`. A caller without the column profile gets null (masked) and no assessment is read.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { RegisterReader } from "../register/register-reads";
import type { ReadResult } from "../register/visible-organisation";
import { latestAssessmentOf } from "./latest-assessment";
import { allAssessments, assessmentsOfStakeholders, mayReadAssessments } from "./relationship-reads";
import type { AssessedStatus } from "./relationship-settings";

export type RelationshipStatus = AssessedStatus | "not-assessed";

/** The stamp the latest-assessment order reads, from a stored row. A row with no date sorts as the oldest. */
export const stampOf = (row: StoredRecord) => ({
  id: row.id,
  assessedOn: typeof row.assessedOn === "string" ? row.assessedOn : "",
  createdOn: typeof row.createdOn === "string" ? row.createdOn : "",
});

/** The id in a stakeholder reference, which the store may give as `<table>:<id>` or as the bare id. */
export const stakeholderIdOf = (reference: unknown): string => String(reference).replace(/^(person|organisation):/, "");

/** Rows grouped by stakeholder id. */
export function groupedByStakeholder(rows: readonly StoredRecord[]): Map<string, StoredRecord[]> {
  const groups = new Map<string, StoredRecord[]>();
  for (const row of rows) {
    const stakeholder = stakeholderIdOf(row.stakeholder);
    groups.set(stakeholder, [...(groups.get(stakeholder) ?? []), row]);
  }
  return groups;
}

/** The status of each stakeholder. The value is null for every one when the caller may not see assessments. */
export async function relationshipStatusesOf(reader: RegisterReader, stakeholderIds: readonly string[]): Promise<ReadResult<Map<string, RelationshipStatus | null>>> {
  const statuses = new Map<string, RelationshipStatus | null>();
  if (!(await mayReadAssessments(reader))) {
    for (const id of stakeholderIds) statuses.set(id, null);
    return { ok: true, value: statuses };
  }
  const read = await assessmentsOfStakeholders(reader, stakeholderIds);
  if (!read.ok) return read;
  const groups = groupedByStakeholder(read.value);
  for (const id of stakeholderIds) {
    const latest = latestAssessmentOf((groups.get(id) ?? []).map((row) => ({ ...stampOf(row), row })));
    statuses.set(id, latest === null ? "not-assessed" : (latest.row.statusRating as AssessedStatus));
  }
  return { ok: true, value: statuses };
}

/**
 * The ids of the stakeholders whose status is `status` (CR-F025-03 part A, the register list's filter), read over at most
 * 1,000 assessments and, for `not-assessed`, at most 1,000 people and 1,000 organisations. The caller has the profile:
 * the door refuses the filter for anyone else before it comes here.
 */
export async function stakeholderIdsWithStatus(reader: RegisterReader, status: RelationshipStatus): Promise<ReadResult<string[]>> {
  const assessments = await allAssessments(reader);
  if (!assessments.ok) return assessments;
  const latestStatus = new Map<string, string>();
  for (const [stakeholder, group] of groupedByStakeholder(assessments.value.rows)) {
    const latest = latestAssessmentOf(group.map((row) => ({ ...stampOf(row), row })));
    if (latest !== null) latestStatus.set(stakeholder, String(latest.row.statusRating));
  }
  if (status !== "not-assessed") return { ok: true, value: [...latestStatus].filter(([, one]) => one === status).map(([id]) => id) };
  const everyone: string[] = [];
  for (const table of ["person", "organisation"] as const) {
    const read = await reader.listAll(table, { fields: ["state"] });
    if (!read.ok) return read;
    everyone.push(...read.value.rows.map((row) => row.id));
  }
  return { ok: true, value: everyone.filter((id) => !latestStatus.has(id)) };
}

/** The status of one stakeholder; null when the caller may not see assessments. */
export async function relationshipStatusOf(reader: RegisterReader, stakeholderId: string): Promise<ReadResult<RelationshipStatus | null>> {
  const read = await relationshipStatusesOf(reader, [stakeholderId]);
  return read.ok ? { ok: true, value: read.value.get(stakeholderId) ?? null } : read;
}
