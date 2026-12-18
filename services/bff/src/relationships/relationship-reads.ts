// F-025 T035 (FR-007, FR-019, NFR-001): how the relationship views read assessments. Every read is made as the signed-in
// user through the register reader (F-014), which asks F-006 for each row, hides the opinion fields the user may not see
// and writes the access-log entry. This file adds what is F-025's own: no read at all for a caller without the column
// profile, at most 1,000 rows (`complete: false` beyond), and `whereIn` batches of at most 100 stakeholder ids.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { RegisterReader, RowsRead } from "../register/register-reads";
import type { ReadResult } from "../register/visible-organisation";
import { holdsAssessmentProfile } from "./assessment-rules";
import { RELATIONSHIP_SETTING_KEYS } from "./relationship-settings";

/** The most rows one view reads from one table (the plan's read cap, ten pages of 100). */
export const READ_CAP_ROWS = 1000;
/** The most ids one `whereIn` takes. */
const IDS_PER_BATCH = 100;

/** What a view needs from an assessment row: the stakeholder, the dates that order it, and the opinion fields. */
export const ASSESSMENT_FIELDS = [
  "stakeholder", "statusRating", "sentiment", "power", "proximity", "interest", "urgency", "priorityScore", "comment", "assessedBy", "assessedOn", "createdOn",
];

/** The rows of the three settings, as the user (F-006 decides who may view configuration). A missing row is simply absent. */
export function relationshipSettingRows(reader: RegisterReader): Promise<ReadResult<StoredRecord[]>> {
  return reader.listIn("setting", "key", Object.values(RELATIONSHIP_SETTING_KEYS), { fields: ["key", "value"] });
}

/** Whether the caller may see assessment opinion at all. A caller who may not causes no assessment read (FR-007). */
export async function mayReadAssessments(reader: RegisterReader): Promise<boolean> {
  return holdsAssessmentProfile(await reader.user());
}

/** Every assessment the user may open, up to the cap. A caller without the profile gets none and no read is made. */
export async function allAssessments(reader: RegisterReader): Promise<ReadResult<RowsRead>> {
  if (!(await mayReadAssessments(reader))) return { ok: true, value: { rows: [], complete: true } };
  const read = await reader.listAll("assessment", { fields: ASSESSMENT_FIELDS });
  if (!read.ok) return read;
  const overCap = read.value.rows.length > READ_CAP_ROWS;
  return { ok: true, value: { rows: read.value.rows.slice(0, READ_CAP_ROWS), complete: read.value.complete && !overCap } };
}

/** The assessments of the named stakeholders, asked for 100 ids at a time. No profile, no read. */
export async function assessmentsOfStakeholders(reader: RegisterReader, stakeholderIds: readonly string[]): Promise<ReadResult<StoredRecord[]>> {
  const ids = [...new Set(stakeholderIds)];
  if (ids.length === 0 || !(await mayReadAssessments(reader))) return { ok: true, value: [] };
  const found: StoredRecord[] = [];
  for (let start = 0; start < ids.length; start += IDS_PER_BATCH) {
    const read = await reader.listIn("assessment", "stakeholder", ids.slice(start, start + IDS_PER_BATCH), { fields: ASSESSMENT_FIELDS });
    if (!read.ok) return read;
    found.push(...read.value);
  }
  return { ok: true, value: found };
}
