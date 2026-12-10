// F-027: the second check of every report row (data-model section 4.3; P7 "twice-checked"). The reporting service has
// already applied its own row rules, but as of its last refresh. This check uses the record as it is now, read as the
// viewer, and drops the row when in doubt.
import type { ReportRow, ReportTable } from "../../../../connectors/reports/mapping";
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { canSee, type Scope, type Sensitivity, type UserAccess } from "../../../../packages/access-model";
import type { TableName } from "../../../../packages/canonical-model/types";
import { problemOfStoreFailure } from "../api/register-problems";
import { isRemoved } from "../interactions/interaction-view";
import type { RegisterReader } from "../register/register-reads";
import { distinctValues, failedWith, succeeded, textOf, type ReportTables, type Result } from "./report-types";

export type RecordKind = "organisation" | "person" | "interaction" | "commitment" | "risk";

/** What the check needs to know about a record as it is now. */
export interface LiveRecord {
  scope?: Scope;
  sensitivity?: Sensitivity;
  /** "active" or "archived". */
  state: string;
  /** Interactions only. */
  interactionStatus?: string;
  removed?: boolean;
  /** Organisations only: the name shown, read here so it is not read twice. */
  name?: string;
  /** Risks only: whether it is flagged as escalated now. */
  escalated?: boolean;
  /** The record as the store returned it: what the access-log entry is decided from. */
  record?: StoredRecord;
}

/** Per kind, the records the store returned to the viewer. An id that is absent may not be shown. */
export type LiveRecords = Record<RecordKind, Map<string, LiveRecord>>;

export function emptyLiveRecords(): LiveRecords {
  return { organisation: new Map(), person: new Map(), interaction: new Map(), commitment: new Map(), risk: new Map() };
}

/** One record a row depends on. */
interface Governing {
  kind: RecordKind;
  column: string;
}

// The record a table's row is about, for the tables whose row is one record.
const OWN_RECORD: Partial<Record<ReportTable, Governing>> = {
  Organisations: { kind: "organisation", column: "organisationId" },
  Stakeholders: { kind: "person", column: "stakeholderId" },
  Interactions: { kind: "interaction", column: "interactionId" },
  Commitments: { kind: "commitment", column: "commitmentId" },
  Risks: { kind: "risk", column: "riskId" },
};

/**
 * The records a row names, all of which must be visible (data-model section 4.3). An artefact link names a commitment
 * or a risk, told apart by `artefactKind`; its stakeholder and interaction columns may be empty.
 */
function governingOf(table: ReportTable, row: ReportRow): Governing[] {
  const own = OWN_RECORD[table];
  if (own) return [own];
  const interaction: Governing = { kind: "interaction", column: "interactionId" };
  const stakeholder: Governing = { kind: "person", column: "stakeholderId" };
  if (table === "InteractionTopics") return [interaction];
  if (table === "InteractionLinks") return [interaction, stakeholder];
  const named = [stakeholder, interaction].filter((governing) => textOf(row[governing.column]) !== "");
  return [{ kind: row.artefactKind === "risk" ? "risk" : "commitment", column: "artefactId" }, ...named];
}

/** The rules a row must pass on its own values (data-model section 4.3, step 2). */
function passesRowRules(viewer: UserAccess, table: ReportTable, row: ReportRow): boolean {
  const sensitivity = textOf(row.sensitivity) as Sensitivity;
  if (textOf(row.scope) === "" || sensitivity === ("" as Sensitivity) || sensitivity === "restricted") return false;
  if (row.dataClass !== "general" && row.dataClass !== "sensitive") return false;
  if (!canSee(viewer, row.scope as Scope, sensitivity) || row.recordState !== "active") return false;
  return table !== "Interactions" || (row.status === "confirmed" && row.removal === null);
}

/**
 * The row as it stands now, or undefined when it may not be shown. For a table whose row is one record, the record's
 * current scope, level and state replace the values the report carried. A link row keeps its own, and passes only when
 * every record it names passes.
 */
function checkedRow(viewer: UserAccess, table: ReportTable, row: ReportRow, live: LiveRecords): ReportRow | undefined {
  for (const { kind, column } of governingOf(table, row)) {
    const record = live[kind].get(textOf(row[column]));
    if (!record || !canSee(viewer, record.scope, record.sensitivity)) return undefined;
    if (record.sensitivity === "restricted" || record.state !== "active") return undefined;
    if (kind === "interaction" && (record.interactionStatus !== "confirmed" || record.removed)) return undefined;
  }
  let current = row;
  const own = OWN_RECORD[table];
  if (own) {
    const record = live[own.kind].get(textOf(row[own.column]))!;
    current = { ...row, scope: record.scope!, sensitivity: record.sensitivity!, recordState: record.state };
  }
  return passesRowRules(viewer, table, current) ? current : undefined;
}

/** The rows that may be shown. `onDrop` is called once for every row left out. */
export function keptRows(viewer: UserAccess, tables: ReportTables, live: LiveRecords, onDrop: () => void): ReportTables {
  const kept = Object.entries(tables).map(([table, rows]) => {
    const checked = rows.flatMap((row) => {
      const current = checkedRow(viewer, table as ReportTable, row, live);
      if (!current) {
        onDrop();
        const why = governingOf(table as ReportTable, row).map(({ kind, column }) => {
          const r = live[kind].get(String(row[column]));
          return `${kind}:${r ? `${r.scope}/${r.sensitivity}/${r.state}/${r.interactionStatus ?? ""}/${r.removed ?? ""}/${canSee(viewer, r.scope, r.sensitivity)}` : "ABSENT"}:${String(row[column])}`;
        });
        console.log("F027DROP " + JSON.stringify({ viewer: viewer.hubUserId.slice(-12), table, row: [row.scope, row.sensitivity, row.status, row.recordState, row.dataClass], why }));
      }
      return current ? [current] : [];
    });
    return [table, checked];
  });
  return Object.fromEntries(kept) as ReportTables;
}

// ----- reading the records as they are now -----

const COMMON_FIELDS = ["scope", "sensitivity", "state"];

const FIELDS: Record<RecordKind, string[]> = {
  organisation: [...COMMON_FIELDS, "name"],
  person: COMMON_FIELDS,
  interaction: [...COMMON_FIELDS, "status", "removal"],
  commitment: COMMON_FIELDS,
  risk: [...COMMON_FIELDS, "escalated"],
};

/** The ids of each kind that any returned row names. */
function namedIds(tables: ReportTables): Record<RecordKind, string[]> {
  const linksTo = (kind: string) => tables.ArtefactLinks.filter((row) => row.artefactKind === kind);
  return {
    organisation: distinctValues(tables.Organisations, "organisationId"),
    person: distinctValues([...tables.Stakeholders, ...tables.InteractionLinks, ...tables.ArtefactLinks], "stakeholderId"),
    interaction: distinctValues([...tables.Interactions, ...tables.InteractionLinks, ...tables.InteractionTopics, ...tables.ArtefactLinks], "interactionId"),
    commitment: [...new Set([...distinctValues(tables.Commitments, "commitmentId"), ...distinctValues(linksTo("commitment"), "artefactId")])],
    risk: [...new Set([...distinctValues(tables.Risks, "riskId"), ...distinctValues(linksTo("risk"), "artefactId")])],
  };
}

function liveRecordOf(kind: RecordKind, record: StoredRecord): LiveRecord {
  return {
    scope: record.scope as Scope | undefined,
    sensitivity: record.sensitivity as Sensitivity | undefined,
    state: record.state === "archived" ? "archived" : "active",
    record,
    ...(kind === "interaction" ? { interactionStatus: textOf(record.status), removed: isRemoved(record) } : {}),
    ...(kind === "organisation" ? { name: textOf(record.name) } : {}),
    ...(kind === "risk" ? { escalated: record.escalated === true } : {}),
  };
}

/**
 * Reads, as the viewer, every record the rows name. F-006 returns only what the viewer may see now. A read that fails
 * gives no view at all, never one worked out from the report's own values (fail closed).
 */
export async function readLiveRecords(reader: RegisterReader, tables: ReportTables): Promise<Result<LiveRecords>> {
  const live = emptyLiveRecords();
  const ids = namedIds(tables);
  const reads = (Object.keys(FIELDS) as RecordKind[]).map(async (kind) => {
    const read = await reader.listIn(kind as TableName, "id", ids[kind], { fields: FIELDS[kind], includeArchived: true });
    if (read.ok) for (const record of read.value) live[kind].set(record.id, liveRecordOf(kind, record));
    return read;
  });
  const failed = (await Promise.all(reads)).find((read) => !read.ok);
  if (failed && !failed.ok) return failedWith(problemOfStoreFailure(reader.settingsStoreFailure() ?? failed.failure, "many"));
  return succeeded(live);
}
