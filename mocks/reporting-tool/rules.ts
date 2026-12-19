// WM-02 to WM-04 of the reporting mock: what a push carries, and what the mock flags (mock specification section 4). The
// classes of the fields are the same canonical ones the warehouse contract copies, so they are read the same way.
import { classOfField } from "../data-warehouse/rules";
import type { ReceivedRecord } from "../shared/wider-backend-core";

const ENVELOPE = ["rowId", "sourceTable", "scope", "sensitivity"] as const;
/** The one report's audience (data-model section 5, Q2): Network, up to General. */
const AUDIENCE = { scope: "network", sensitivity: "general" } as const;

/** A row as received. Its shape is not trusted: the log is written before the body is checked. */
interface ReceivedReportRow {
  rowId?: unknown;
  sourceTable?: unknown;
  scope?: unknown;
  sensitivity?: unknown;
  fields?: unknown;
}

const fieldNamesOf = (row: ReceivedReportRow): string[] => (row.fields && typeof row.fields === "object" ? Object.keys(row.fields) : []);

/** WM-03: why the mock must never have received this row, or nothing. */
function neverReceiveReason(row: ReceivedReportRow, mustExclude: ReadonlySet<string>, ringFencedScopes: readonly string[]): string | undefined {
  if (typeof row.rowId === "string" && mustExclude.has(row.rowId)) return "must-exclude";
  if (row.sensitivity === "restricted") return "restricted";
  if (typeof row.scope === "string" && ringFencedScopes.includes(row.scope)) return "ring-fenced";
  if (fieldNamesOf(row).some((field) => classOfField(row.sourceTable, field) === "opinion")) return "opinion";
  return undefined;
}

/** WM-02 to WM-04 for one push: the row ids, each field with its class, and what is flagged. Never a value. */
export function receivedFromPush(
  body: unknown, mustExclude: ReadonlySet<string>, approvedClasses: readonly string[], ringFencedScopes: readonly string[],
): ReceivedRecord {
  const rawRows = (body as { rows?: unknown } | undefined)?.rows;
  const rows = Array.isArray(rawRows) ? (rawRows as unknown[]).filter((row): row is ReceivedReportRow => row !== null && typeof row === "object") : [];
  const received: ReceivedRecord = { rowIds: [], fields: [], flags: [] };
  const seenFields = new Set<string>();
  for (const row of rows) {
    const rowId = typeof row.rowId === "string" ? row.rowId : "(no id)";
    received.rowIds.push(rowId);
    if (neverReceiveReason(row, mustExclude, ringFencedScopes)) received.flags.push({ rowId, flag: "never-receive" });
    if (row.scope !== AUDIENCE.scope || row.sensitivity !== AUDIENCE.sensitivity) received.flags.push({ rowId, flag: "outside-audience" });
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
