// CON-24's one mapping module (data-model section 3.2; FR-001, FR-004, FR-012; CF-03). The fields each table sends, their
// classes, and the one place a hub record becomes a warehouse row. The names and classes are copied from the plan's export
// contract, which copies F-005's canonical schemas; tests/unit/warehouse-mapping.test.ts (T-MAP-01) compares them one by one.
// Opinion fields have no entry here, so none can be sent (P-06). The class filter is F-002's `filterDataClasses`.
import { filterDataClasses } from "../shared/data-class-filter";
import type { ExportableRecord } from "../shared/wider-backend";

export const WAREHOUSE_CONTRACT_PATH = "specs/042-data-warehouse-database-and/contracts/data-warehouse.openapi.yaml";

export type WarehouseTable = "interaction" | "commitment" | "risk";
export const WAREHOUSE_TABLES: readonly WarehouseTable[] = ["interaction", "commitment", "risk"];

/** The fields each table may send and the class of each (data-model section 3.2). */
export const MAPPED_FIELDS: Readonly<Record<WarehouseTable, Readonly<Record<string, string>>>> = {
  interaction: { subject: "general", interactionType: "general", occurredAt: "general", sourceType: "general", status: "general", responsiblePerson: "general-personal", summary: "sensitive", decisions: "sensitive", outcomes: "sensitive" },
  commitment: { title: "general", dueDate: "general", status: "general", sourceInteraction: "general", responsiblePerson: "general-personal", description: "sensitive", closureNote: "sensitive" },
  risk: { title: "general", category: "general", likelihood: "general", consequence: "general", rating: "general", status: "general", escalated: "general", escalatedOn: "general", responsiblePerson: "general-personal", escalatedTo: "general-personal", description: "sensitive", actions: "sensitive" },
};

/** Fields the hub holds and the warehouse never gets, with the reason (data-model section 3.2). */
export const NOT_MAPPED_FIELDS: Readonly<Record<WarehouseTable, readonly string[]>> = {
  interaction: ["sourceLink"], // a link into the hub, of no use in the warehouse (Proposal)
  commitment: ["madeBy"], // DEC-F042-23: says which side made it; no requirement needs it here
  risk: [],
};

/** The canonical fields of class `opinion`. They are never mapped; a record that holds a value is left out whole (rule 6). */
export const OPINION_FIELDS: Readonly<Record<WarehouseTable, readonly string[]>> = {
  interaction: ["notes", "stakeholderViews", "sentiment"],
  commitment: [],
  risk: [],
};

/** Classes that are never sent, whatever the approved list says (FR-012). */
export const NEVER_SENT_CLASSES: readonly string[] = ["restricted", "opinion", "prohibited"];

export interface WarehouseRow {
  sourceRecordId: string;
  sourceTable: WarehouseTable;
  scope: string;
  sensitivity: string;
  loadTime: string;
  fields: Record<string, unknown>;
}

export interface MappedRecord {
  row: WarehouseRow;
  /** Each field the record holds that was not sent, with its class. Never a value. */
  dropped: Array<{ fieldName: string; dataClass: string }>;
}

export const isWarehouseTable = (table: string): table is WarehouseTable => (WAREHOUSE_TABLES as readonly string[]).includes(table);

/** The approved classes the filter may let through: the target's list without the classes that are never sent. */
export const sendableClasses = (approved: readonly string[]): string[] => approved.filter((dataClass) => !NEVER_SENT_CLASSES.includes(dataClass));

/**
 * Maps one record that passed the row rules. A field with no stored value is left out; `rating` is the one mapped field that
 * may be null, and a stored null is sent as null. Fields of a class the target is not approved for are dropped and named.
 */
export function mapRecord(exportable: ExportableRecord, loadTime: string, approvedClasses: readonly string[]): MappedRecord {
  const table = exportable.table as WarehouseTable;
  const classes = MAPPED_FIELDS[table];
  const held: Record<string, unknown> = {};
  for (const field of Object.keys(classes)) {
    const value = exportable.record[field];
    if (value === undefined) continue;
    // Only `rating` may be null: any other null is a field with no value.
    if (value === null && field !== "rating") continue;
    held[field] = value;
  }
  const filtered = filterDataClasses({ value: held, approvedDataClasses: classes as Record<string, string>, targetApprovedDataClasses: sendableClasses(approvedClasses), processingLocation: "Australia" });
  return {
    row: {
      sourceRecordId: exportable.record.id,
      sourceTable: table,
      scope: String(exportable.record.scope),
      sensitivity: String(exportable.record.sensitivity),
      loadTime,
      fields: filtered.value,
    },
    dropped: filtered.omittedFieldNames.map((fieldName) => ({ fieldName, dataClass: classes[fieldName] })),
  };
}
