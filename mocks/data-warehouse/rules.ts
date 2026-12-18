// WM-02 to WM-04 of the warehouse mock: what a load carries, and what the mock flags (mock specification section 4).
// The class of each field is read from the contract, which copies F-005's canonical classes (x-data-class).
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import type { ReceivedRecord } from "../shared/wider-backend-core";
import { WAREHOUSE_CONTRACT_PATH } from "./description";

export type WarehouseTable = "interaction" | "commitment" | "risk";
const FIELD_SCHEMAS: Record<WarehouseTable, string> = { interaction: "InteractionFields", commitment: "CommitmentFields", risk: "RiskFields" };
const ENVELOPE = ["sourceRecordId", "sourceTable", "scope", "sensitivity", "loadTime"] as const;
// Opinion fields have no property in the contract, so a row that carries one still needs its class named (P-06).
const OPINION_FIELDS = new Set(["notes", "stakeholderViews", "sentiment"]);

/** A row as received. Its shape is not trusted: the log is written before the body is checked. */
export interface ReceivedRow {
  sourceRecordId?: unknown;
  sourceTable?: unknown;
  scope?: unknown;
  sensitivity?: unknown;
  fields?: unknown;
}

type ClassesByTable = Record<WarehouseTable, Record<string, string>>;
let classesOfFields: ClassesByTable | undefined;

function fieldClasses(): ClassesByTable {
  if (classesOfFields) return classesOfFields;
  const schemas = (parse(readFileSync(WAREHOUSE_CONTRACT_PATH, "utf8")) as { components: { schemas: Record<string, { properties: Record<string, Record<string, string>> }> } }).components.schemas;
  const read = (table: WarehouseTable) => Object.fromEntries(Object.entries(schemas[FIELD_SCHEMAS[table]].properties).map(([field, schema]) => [field, schema["x-data-class"]]));
  classesOfFields = { interaction: read("interaction"), commitment: read("commitment"), risk: read("risk") };
  return classesOfFields;
}

/** The class of a received field: the contract's, `opinion` for an opinion field, `unknown` for anything else. */
export function classOfField(table: unknown, field: string): string {
  const declared = typeof table === "string" ? fieldClasses()[table as WarehouseTable]?.[field] : undefined;
  return declared ?? (OPINION_FIELDS.has(field) ? "opinion" : "unknown");
}

export interface SeededRowMarks {
  /** `sourceRecordId` of each seed row whose item is `mustExclude: true`. */
  mustExclude: ReadonlySet<string>;
}

const fieldNamesOf = (row: ReceivedRow): string[] => (row.fields && typeof row.fields === "object" ? Object.keys(row.fields) : []);

/** WM-03: why the mock must never have received this row, or nothing. */
export function neverReceiveReason(row: ReceivedRow, marks: SeededRowMarks, ringFencedScopes: readonly string[]): string | undefined {
  if (typeof row.sourceRecordId === "string" && marks.mustExclude.has(row.sourceRecordId)) return "must-exclude";
  if (row.sensitivity === "restricted") return "restricted";
  if (typeof row.scope === "string" && ringFencedScopes.includes(row.scope)) return "ring-fenced";
  if (fieldNamesOf(row).some((field) => classOfField(row.sourceTable, field) === "opinion")) return "opinion";
  return undefined;
}

/** WM-02, WM-03 and WM-04 for one load: the row ids, each field with its class, and what is flagged. Never a value. */
export function receivedFromLoad(body: unknown, marks: SeededRowMarks, approvedClasses: readonly string[], ringFencedScopes: readonly string[]): ReceivedRecord {
  const rawRows = (body as { rows?: unknown } | undefined)?.rows;
  const rows = Array.isArray(rawRows) ? (rawRows as unknown[]).filter((row): row is ReceivedRow => row !== null && typeof row === "object") : [];
  const received: ReceivedRecord = { rowIds: [], fields: [], flags: [] };
  const seenFields = new Set<string>();
  for (const row of rows) {
    const rowId = typeof row.sourceRecordId === "string" ? row.sourceRecordId : "(no id)";
    received.rowIds.push(rowId);
    if (neverReceiveReason(row, marks, ringFencedScopes)) received.flags.push({ rowId, flag: "never-receive" });
    const named: Array<[string, string]> = [
      ...ENVELOPE.filter((field) => field in row).map((field): [string, string] => [field, "general"]),
      ...fieldNamesOf(row).map((field): [string, string] => [field, classOfField(row.sourceTable, field)]),
    ];
    for (const [name, dataClass] of named) {
      if (seenFields.has(name)) continue;
      seenFields.add(name);
      received.fields.push({ name, dataClass });
      if (!approvedClasses.includes(dataClass)) received.flags.push({ rowId, fieldName: name, flag: "class-not-approved" });
    }
  }
  return received;
}
