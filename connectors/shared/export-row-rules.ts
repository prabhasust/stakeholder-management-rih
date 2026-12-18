// The row rules of CON-24 and CON-26: which records are never sent (data-model section 3.3; FR-001, FR-012; US1-2).
// A record that matches a rule is left out whole, named with the reason, and never mapped. The rules run in the table's
// order and the first match wins. This file reads no setting and sends nothing: the gateway passes the two setting-derived
// inputs in `rules`, and the connector passes what differs between its targets in `options`.
import type { ExportRowRules, ExportableRecord, RefusedRow } from "./wider-backend";

export type RefusedReason =
  | "missing_scope" | "missing_sensitivity" | "restricted_record" | "ring_fenced_scope" | "unsupported_scope"
  | "opinion_unreadable" | "opinion_value" | "unsupported_table";

/** A refused record. For `opinion_value`, `opinionFieldsHeld` names each opinion field that holds a value (never the value). */
export interface RefusedRecord extends RefusedRow {
  reason: RefusedReason;
  table: string;
  opinionFieldsHeld?: string[];
}

export interface RowRuleOptions {
  /** The tables this target carries; any other is `unsupported_table`. */
  supportedTables: readonly string[];
  /** The canonical fields of class `opinion` in a table. */
  opinionFieldsOf(table: string): readonly string[];
}

const SENDABLE_SCOPES = ["network", "retail-facing"];
const LEVELS = ["general", "sensitive", "restricted"];
const NETWORK_AND_RETAIL = "network-and-retail-facing";

const isBlank = (value: unknown): boolean => value === undefined || value === null || value === "";
/** A value the record holds: not null, not empty, not missing. */
const holdsValue = (value: unknown): boolean => !isBlank(value);

/** A spanning scope counts as ring-fenced when either side is (data-model section 3.3, rule 3). */
function inRingFence(scope: string, rules: ExportRowRules): boolean {
  if (rules.ringFencedScopes.includes(scope)) return true;
  return scope === NETWORK_AND_RETAIL && (rules.ringFencedScopes.includes("network") || rules.ringFencedScopes.includes("retail-facing"));
}

/** The first rule a record breaks, or undefined when it may be sent. */
function firstRuleBroken(exportable: ExportableRecord, rules: ExportRowRules, options: RowRuleOptions): { reason: RefusedReason; opinionFieldsHeld?: string[] } | undefined {
  const { record, table } = exportable;
  const scope = record.scope;
  const level = record.sensitivity;
  if (isBlank(scope)) return { reason: "missing_scope" };
  // A level the hub does not know is treated as missing: a record whose level cannot be read is not sent.
  if (isBlank(level) || !LEVELS.includes(String(level))) return { reason: "missing_sensitivity" };
  if (level === "restricted") return { reason: "restricted_record" };
  if (inRingFence(String(scope), rules)) return { reason: "ring_fenced_scope" };
  if (!SENDABLE_SCOPES.includes(String(scope))) return { reason: "unsupported_scope" };
  if (rules.tablesWithUnreadableOpinion.includes(table)) return { reason: "opinion_unreadable" };
  const held = options.opinionFieldsOf(table).filter((field) => holdsValue(record[field]));
  if (held.length > 0) return { reason: "opinion_value", opinionFieldsHeld: held };
  if (!options.supportedTables.includes(table)) return { reason: "unsupported_table" };
  return undefined;
}

/** Splits the records into those that may be mapped and those left out, each left out with its reason. Order is kept. */
export function applyRowRules(records: readonly ExportableRecord[], rules: ExportRowRules, options: RowRuleOptions): { kept: ExportableRecord[]; refused: RefusedRecord[] } {
  const kept: ExportableRecord[] = [];
  const refused: RefusedRecord[] = [];
  for (const exportable of records) {
    const broken = firstRuleBroken(exportable, rules, options);
    if (broken === undefined) kept.push(exportable);
    else refused.push({ sourceRecordId: exportable.record.id, table: exportable.table, ...broken });
  }
  return { kept, refused };
}

/** The refused rows as a result names them: id and reason only. */
export const refusedRowsOf = (refused: readonly RefusedRecord[]): RefusedRow[] => refused.map(({ sourceRecordId, reason }) => ({ sourceRecordId, reason }));
