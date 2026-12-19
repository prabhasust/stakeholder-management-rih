// CON-26's one mapping module (data-model sections 3.2 and 5; FR-009, FR-010, FR-012; CF-03). A report carries commitments and
// risks. The fields each table sends, their classes, and the one place a hub record becomes a report row. The names and classes
// are copied from the plan's reporting contract, which copies F-005's canonical schemas; tests/unit/reporting-mapping.test.ts
// (T-MAP-01) compares them one by one. Opinion fields have no entry here, so none can be sent (P-06). The class filter is
// F-002's `filterDataClasses`. This file holds no access rule: who may see the report is the hub's, before the push (CF-04).
import { filterDataClasses } from "../shared/data-class-filter";
import type { ExportableRecord } from "../shared/wider-backend";

export const REPORTING_CONTRACT_PATH = "specs/042-data-warehouse-database-and/contracts/reporting-tool.openapi.yaml";

export type ReportTable = "commitment" | "risk";
export const REPORT_TABLES: readonly ReportTable[] = ["commitment", "risk"];

/** The fields each table may send and the class of each (data-model section 3.2). */
export const MAPPED_FIELDS: Readonly<Record<ReportTable, Readonly<Record<string, string>>>> = {
  commitment: { title: "general", dueDate: "general", status: "general", sourceInteraction: "general", responsiblePerson: "general-personal", description: "sensitive", closureNote: "sensitive" },
  risk: { title: "general", category: "general", likelihood: "general", consequence: "general", rating: "general", status: "general", escalated: "general", escalatedOn: "general", responsiblePerson: "general-personal", escalatedTo: "general-personal", description: "sensitive", actions: "sensitive" },
};

/** Fields the hub holds and the reporting tool never gets, with the reason. */
export const NOT_MAPPED_FIELDS: Readonly<Record<ReportTable, readonly string[]>> = {
  commitment: ["madeBy"], // DEC-F042-23: says which side made it; no requirement needs it here
  risk: [],
};

/**
 * The canonical fields of class `opinion`, by table. They are never mapped; a record that holds a value is left out whole (rule 6).
 * An interaction is not carried by a report, but one that holds an opinion value is named as that, not as an unsupported table.
 */
export const OPINION_FIELDS: Readonly<Record<string, readonly string[]>> = {
  interaction: ["notes", "stakeholderViews", "sentiment"],
  commitment: [],
  risk: [],
};

/** Classes that are never sent, whatever the approved list says (FR-012). */
export const NEVER_SENT_CLASSES: readonly string[] = ["restricted", "opinion", "prohibited"];

export interface ReportRow {
  /** The record store id of the source record. */
  rowId: string;
  sourceTable: ReportTable;
  scope: string;
  sensitivity: string;
  fields: Record<string, unknown>;
}

export interface MappedRecord {
  row: ReportRow;
  /** Each field the record holds that was not sent, with its class. Never a value. */
  dropped: Array<{ fieldName: string; dataClass: string }>;
}

export const isReportTable = (table: string): table is ReportTable => (REPORT_TABLES as readonly string[]).includes(table);

/** The approved classes the filter may let through: the target's list without the classes that are never sent. */
export const sendableClasses = (approved: readonly string[]): string[] => approved.filter((dataClass) => !NEVER_SENT_CLASSES.includes(dataClass));

/**
 * Maps one record that passed the row rules. A field with no stored value is left out; `rating` is the one mapped field whose
 * stored null is sent as null. Fields of a class the target is not approved for are dropped and named.
 */
export function mapRecord(exportable: ExportableRecord, approvedClasses: readonly string[]): MappedRecord {
  const table = exportable.table as ReportTable;
  const classes = MAPPED_FIELDS[table];
  const held: Record<string, unknown> = {};
  for (const field of Object.keys(classes)) {
    const value = exportable.record[field];
    if (value === undefined) continue;
    if (value === null && field !== "rating") continue;
    held[field] = value;
  }
  const filtered = filterDataClasses({ value: held, approvedDataClasses: classes as Record<string, string>, targetApprovedDataClasses: sendableClasses(approvedClasses), processingLocation: "Australia" });
  return {
    row: { rowId: exportable.record.id, sourceTable: table, scope: String(exportable.record.scope), sensitivity: String(exportable.record.sensitivity), fields: filtered.value },
    dropped: filtered.omittedFieldNames.map((fieldName) => ({ fieldName, dataClass: classes[fieldName] })),
  };
}
