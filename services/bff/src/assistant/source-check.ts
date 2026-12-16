// F-019 T026: the hub's source check, SCK-01 to SCK-07 (FR-004, FR-005, FR-033; data-model §10.1; Decision PF1).
// Before any answer is shown, every distinct source the assistant cites is read again as the asking user, through the
// same read paths every other screen uses: a record through F-006's `readOne`, a document through F-007's documents
// gateway. Any failure withholds the whole answer. Two kinds of failure, and the access one wins (SCK-07):
//   denied      the user may not open the source, or it is gone (deleted and hidden look the same, PF1)
//   unapproved  the source is not a hub record or document, or is not approved for answers (a draft, an archived
//               record, an unconfirmed capture item, an unverified row, a position version that is not current)
// Every source is checked, with no stop at the first failure, so a refused source after an unapproved one still gives
// `denied` and its alert. `readOne` also logs a restricted read (F-006 `logReturnedRows`, data-model §5.3).
import type { AssistantCitation } from "../../../../connectors/assistant/port";
import type { DocumentPointer, DocumentRef } from "../../../../connectors/document-store/port";
import type { ConnectorResult } from "../../../../connectors/shared/result";
import { TABLE_FIELDS, type TableName } from "../../../../packages/canonical-model/types";
import { readOne } from "../access/access-reads";
import type { AccessRequest } from "../access/access-request";
import { recordDoorFieldsOf } from "../records/record-door-fields";
import type { LoggedSource } from "./ai-query-entry";
import { linkOf, plainTitleOf, TITLE_FIELD_OF_OTHER_TABLES, type AnswerSource, type Level } from "./answer-view";
import { documentLogIdOf } from "./document-log-id";

/** One source that passed: what the reply shows and what the AI query entry logs. */
export interface CheckedSource { shown: AnswerSource; logged: LoggedSource }

/** Why one source failed (data-model §1: `denied` or `withheld_unapproved_source`). */
export type SourceFailure = "denied" | "unapproved";

/** The result for the whole answer: every source passed, or the one failure that decides the outcome. */
export type SourceCheckResult = { kind: "passed"; sources: CheckedSource[] } | { kind: "denied" } | { kind: "unapproved" };

/** What the check reads with: the user's own record reads, and their documents gateway when there is one. */
export interface SourceReaders {
  records: AccessRequest;
  /** Absent: no document can be read as this user, so a document source is `denied` (fail closed). */
  documentDetails?: (ref: DocumentRef) => Promise<ConnectorResult<DocumentPointer>>;
}

const isLevel = (value: unknown): value is Level => value === "general" || value === "sensitive" || value === "restricted";

/** The field a record's title is read from; undefined when the table has none (its plain name is then the title). */
function titleFieldOf(table: TableName): string | undefined {
  return recordDoorFieldsOf(table)?.nameField ?? TITLE_FIELD_OF_OTHER_TABLES[table];
}

/** The fields SCK-05 and SCK-06 need for a table, besides scope, level and state. */
const APPROVAL_FIELDS: Partial<Record<TableName, readonly string[]>> = {
  interaction: ["status"],
  "capture-item": ["status"],
  "migration-row": ["verified"],
  person: ["verified"],
  "position-version": ["position"],
  // SCK-08 (F-022): a position is a source only while it is approved.
  position: ["status"],
};

/**
 * SCK-04 and SCK-05: whether a record the user may open is approved to be an answer's source. An archived record the
 * user can still read is not (A-12); nor is an interaction or capture item that is not confirmed, a migration row that
 * is not verified, or a person marked not verified. SCK-06 (position versions) needs a second read: see below.
 */
function isApprovedRecord(table: TableName, record: Record<string, unknown>): boolean {
  if (record.state !== "active") return false;
  if (table === "interaction" || table === "capture-item") return record.status === "confirmed";
  if (table === "migration-row") return record.verified === true;
  if (table === "person") return record.verified !== false;
  // SCK-08: a never-approved or retired position is not a source, whoever may open it.
  if (table === "position") return record.status === "approved";
  return true;
}

/**
 * SCK-06 and SCK-08: a position version is a source only while it is the current approved version of a position that is approved,
 * read as the user. A draft, in-review, discarded or earlier version, and any version of a retired position, is not.
 */
async function isCurrentPositionVersion(request: AccessRequest, versionId: string, positionId: unknown): Promise<boolean | "denied"> {
  if (typeof positionId !== "string" || positionId === "") return false;
  const position = await readOne(request, "position", positionId, ["currentApprovedVersion", "status"]);
  if (position.status === "failure") return "denied";
  return position.value.status === "approved" && position.value.currentApprovedVersion === versionId;
}

/** SCK-02, SCK-04 to SCK-06: one hub record read as the user. */
async function checkRecord(request: AccessRequest, table: string, id: string): Promise<CheckedSource | SourceFailure> {
  if (!Object.hasOwn(TABLE_FIELDS, table)) return "unapproved";
  const name = table as TableName;
  const titleField = titleFieldOf(name);
  const fields = [...(titleField ? [titleField] : []), "scope", "sensitivity", "state", ...(APPROVAL_FIELDS[name] ?? [])];
  const read = await readOne(request, name, id, fields);
  // Refused, or not found: F-006 answers a deleted and a hidden record the same, and so does this check (PF1).
  if (read.status === "failure") return "denied";
  const { scope, sensitivity } = read.value as { scope?: unknown; sensitivity?: unknown };
  if (typeof scope !== "string" || !isLevel(sensitivity)) return "denied";
  if (!isApprovedRecord(name, read.value)) return "unapproved";
  if (name === "position-version") {
    const current = await isCurrentPositionVersion(request, id, read.value.position);
    if (current !== true) return current === "denied" ? "denied" : "unapproved";
  }
  // A hidden title field comes back masked: the plain table name is shown instead, never the hidden value.
  const value = titleField === undefined ? undefined : read.value[titleField];
  const title = (typeof value === "string" || typeof value === "number") && String(value).trim() !== "" ? String(value).slice(0, 400) : plainTitleOf(table);
  return {
    shown: { kind: "record", table, recordId: id, title, link: linkOf({ kind: "record", table, recordId: id }) },
    logged: { id, scope, sensitivity },
  };
}

/** SCK-03: one document read as the user through the documents gateway, which checks its folder first. */
async function checkDocument(readers: SourceReaders, driveId: string, itemId: string): Promise<CheckedSource | SourceFailure> {
  if (!readers.documentDetails) return "denied";
  const read = await readers.documentDetails({ driveId, itemId });
  // Refused, or 404: deleted and hidden look the same (PF1).
  if (read.status === "failure" || read.value.title.trim() === "") return "denied";
  const { scope, sensitivity } = read.value.folder;
  return {
    shown: { kind: "document", driveId, itemId, title: read.value.title.slice(0, 400), link: linkOf({ kind: "document", driveId, itemId }) },
    // Logged by its v5 uuid, the only form F-006's access log keeps (AM-15; data-model §5.2).
    logged: { id: documentLogIdOf(driveId, itemId), scope, sensitivity },
  };
}

/** The citation's identity, so a source cited twice is read once. */
function citationKeyOf(citation: AssistantCitation): string {
  if (citation.kind === "record") return `record:${citation.record.table}:${citation.record.id}`;
  if (citation.kind === "document") return `document:${citation.document.driveId}:${citation.document.itemId}`;
  return "unknown";
}

/** SCK-01 to SCK-06 for one citation. */
function checkCitation(readers: SourceReaders, citation: AssistantCitation): Promise<CheckedSource | SourceFailure> {
  if (citation.kind === "record") return checkRecord(readers.records, citation.record.table, citation.record.id);
  if (citation.kind === "document") return checkDocument(readers, citation.document.driveId, citation.document.itemId);
  // SCK-01: anything that is not a hub record or document (a web page, an unknown address).
  return Promise.resolve("unapproved");
}

/** Checks every distinct cited source as the user; SCK-07 decides the result. */
export async function checkSources(readers: SourceReaders, citations: readonly AssistantCitation[]): Promise<SourceCheckResult> {
  const distinct = [...new Map(citations.map((citation) => [citationKeyOf(citation), citation])).values()];
  const results: Array<CheckedSource | SourceFailure> = [];
  // One at a time, every one of them: no stop at the first failure (SCK-07).
  for (const citation of distinct) results.push(await checkCitation(readers, citation));
  if (results.includes("denied")) return { kind: "denied" };
  if (results.includes("unapproved")) return { kind: "unapproved" };
  return { kind: "passed", sources: results as CheckedSource[] };
}
