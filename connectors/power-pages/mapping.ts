// The one place CON-21 knows a portal site column (data-model §3.2; FR-015). A column is passed on only when it is listed
// here and its class is approved. The submitter's email address, phone and any other column are not selected and not mapped.
import { mapRow, selectOf, type ColumnMapping } from "../shared/dataverse-mapping";
import type { PortalSubmission } from "./port";

export const SUBMISSION_COLUMNS: readonly ColumnMapping[] = [
  { field: "submissionId", column: "srih_consultationsubmissionid", dataClass: "general" },
  { field: "consultationReference", column: "srih_consultationreference", dataClass: "public" },
  { field: "submitterName", column: "srih_submittername", dataClass: "general-personal" },
  { field: "text", column: "srih_submissiontext", dataClass: "general" },
  { field: "submittedAt", column: "createdon", dataClass: "general" },
];

export const SUBMISSION_SELECT = selectOf(SUBMISSION_COLUMNS);
/** The one order CON-21 asks for. There is no `createdon` cursor: exactly once is kept by identifier (DEC-F039-05). */
export const SUBMISSION_ORDER = "createdon asc,srih_consultationsubmissionid asc";

export const mapSubmissionRow = (row: unknown, approvedDataClasses: readonly string[]) =>
  mapRow<PortalSubmission>(row, SUBMISSION_COLUMNS, approvedDataClasses);
