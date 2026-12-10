// F-024 T042 (FR-011, FR-013, FR-022, FR-025; contracts/document-bff.openapi.yaml): the document doors' routes and the
// Documents tab door. Every read is made as the signed-in user, so the store and F-006 both decide each row; a record
// or a document the user may not open is the same 404 as one that does not exist (FS-ACC-04).
import { decideAction, type UserAccess } from "../../../../packages/access-model";
import type { TableName } from "../../../../packages/canonical-model/types";
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { refuse } from "../access/access-logging-steps";
import { factsOf, storeTableOf } from "../access/record-facts";
import { hubUserNamesOf } from "../register/register-facts";
import { RECORD_KIND_WORDS, type RecordKindWord } from "../documents/document-kinds";
import { contentReplyHeaders, mayServeFile, type Disposition } from "../documents/content-reply";
import { visibleHistoryOf } from "../documents/document-history";
import { documentViewOf, findDocument } from "../documents/document-page";
import { DOCUMENT_SETTING_KEYS, readDocumentSettings, settingSlotsOf } from "../documents/document-settings";
import {
  cappedAt500, documentsOfRecord, documentsWithRole, filteredBy, filterValuesOf, inTabOrder, linkBatchReaderOf, typeValuesOf,
  type ListedDocument, type TabFilters, type TypeValue,
} from "../documents/record-documents";
import {
  checkedQuery, notFound, ok, problemOfRead, readerOf, refusedField, refusedFor, unavailable, UUID,
  type DocumentDoorCall, type DocumentDoorOutcome, type DocumentDoorServices, type DocumentOperation, type DocumentRoute,
} from "./document-door-call";
import { issueCursor, readCursor } from "./record-cursor";

const SEGMENT = "([^/]+)";

/** Method, path and operation of each of the fifteen operations, in the contract's order. */
const ROUTES: ReadonlyArray<{ method: string; pattern: RegExp; operation: DocumentOperation; names: ReadonlyArray<keyof Omit<DocumentRoute, "operation">> }> = [
  { method: "GET", pattern: new RegExp(`^/api/v1/record-documents/${SEGMENT}/${SEGMENT}$`), operation: "listRecordDocuments", names: ["kind", "recordId"] },
  { method: "POST", pattern: /^\/api\/v1\/documents$/, operation: "uploadDocument", names: [] },
  { method: "GET", pattern: new RegExp(`^/api/v1/documents/${SEGMENT}/${SEGMENT}$`), operation: "getDocument", names: ["driveId", "itemId"] },
  { method: "PATCH", pattern: new RegExp(`^/api/v1/documents/${SEGMENT}/${SEGMENT}$`), operation: "changeDocument", names: ["driveId", "itemId"] },
  { method: "GET", pattern: new RegExp(`^/api/v1/documents/${SEGMENT}/${SEGMENT}/history$`), operation: "listDocumentHistory", names: ["driveId", "itemId"] },
  { method: "GET", pattern: new RegExp(`^/api/v1/documents/${SEGMENT}/${SEGMENT}/content$`), operation: "openDocumentContent", names: ["driveId", "itemId"] },
  { method: "PUT", pattern: new RegExp(`^/api/v1/documents/${SEGMENT}/${SEGMENT}/responsible-person$`), operation: "changeDocumentResponsiblePerson", names: ["driveId", "itemId"] },
  { method: "POST", pattern: new RegExp(`^/api/v1/documents/${SEGMENT}/${SEGMENT}/record-links$`), operation: "addDocumentRecordLink", names: ["driveId", "itemId"] },
  { method: "POST", pattern: new RegExp(`^/api/v1/documents/${SEGMENT}/${SEGMENT}/record-links/${SEGMENT}/end$`), operation: "endDocumentRecordLink", names: ["driveId", "itemId", "linkId"] },
  { method: "POST", pattern: new RegExp(`^/api/v1/documents/${SEGMENT}/${SEGMENT}/people$`), operation: "addDocumentPersonLink", names: ["driveId", "itemId"] },
  { method: "POST", pattern: new RegExp(`^/api/v1/documents/${SEGMENT}/${SEGMENT}/people/${SEGMENT}/end$`), operation: "endDocumentPersonLink", names: ["driveId", "itemId", "linkId"] },
  { method: "POST", pattern: new RegExp(`^/api/v1/documents/${SEGMENT}/${SEGMENT}/removal$`), operation: "removeDocument", names: ["driveId", "itemId"] },
  { method: "POST", pattern: new RegExp(`^/api/v1/documents/${SEGMENT}/${SEGMENT}/label-retry$`), operation: "retryDocumentLabel", names: ["driveId", "itemId"] },
  { method: "GET", pattern: /^\/api\/v1\/document-settings$/, operation: "getDocumentSettings", names: [] },
  { method: "PUT", pattern: new RegExp(`^/api/v1/document-settings/${SEGMENT}$`), operation: "changeDocumentSetting", names: ["key"] },
];

/** The document operation a request names, or undefined for any method and path the contract does not declare. */
export function documentRouteOf(method: string | undefined, path: string): DocumentRoute | undefined {
  if (method === undefined) return undefined;
  for (const route of ROUTES) {
    if (route.method !== method) continue;
    const match = route.pattern.exec(path);
    if (!match) continue;
    const found: DocumentRoute = { operation: route.operation };
    route.names.forEach((name, index) => { found[name] = decodeURIComponent(match[index + 1]); });
    return found;
  }
  return undefined;
}

/** The changing operations whose contract has no request body: the path names all they need. */
const WRITES_WITHOUT_BODY: readonly DocumentOperation[] = ["endDocumentRecordLink", "endDocumentPersonLink", "retryDocumentLabel"];

export function documentOperationTakesBody(operation: DocumentOperation): boolean {
  if (WRITES_WITHOUT_BODY.includes(operation)) return false;
  return ROUTES.find((route) => route.operation === operation)?.method !== "GET";
}

// ---- GET /api/v1/record-documents/{table}/{recordId}: a record's Documents tab --------------------------------------

const TAB_PARAMETERS = ["type", "topic", "role", "from", "to", "q", "includeRemoved", "pageSize", "cursor"] as const;
const TYPE_CODE = /^[a-z][a-z0-9-]{0,99}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MOST_ROWS_A_PAGE = 100;

/** The tab's filters from the query, or the parameter that breaks the contract's limits. */
function tabFiltersOf(values: Record<string, string>): { filters: TabFilters } | { refusal: DocumentDoorOutcome } {
  const { type, topic, role, from, to, q, includeRemoved } = values;
  if (type !== undefined && !TYPE_CODE.test(type)) return { refusal: refusedField("type") };
  if (topic !== undefined && !UUID.test(topic)) return { refusal: refusedField("topic") };
  if (role !== undefined && !UUID.test(role)) return { refusal: refusedField("role") };
  if (from !== undefined && !DATE.test(from)) return { refusal: refusedField("from") };
  if (to !== undefined && !DATE.test(to)) return { refusal: refusedField("to") };
  if (q !== undefined && (q.length < 2 || q.length > 100)) return { refusal: refusedField("q") };
  if (includeRemoved !== undefined && includeRemoved !== "true" && includeRemoved !== "false") return { refusal: refusedField("includeRemoved") };
  return { filters: { type, topic, role, from, to, q, includeRemoved: includeRemoved === "true" } };
}

/** The page size asked for, or the default; undefined when it is not a whole number from 1 to 100. */
function pageSizeOf(asked: string | undefined, fallback: number): number | undefined {
  if (asked === undefined) return fallback;
  const size = /^\d{1,3}$/.test(asked) ? Number(asked) : NaN;
  return size >= 1 && size <= MOST_ROWS_A_PAGE ? size : undefined;
}

/**
 * Upload and link on a tab: whether the user may create a document of their own at the record's scope and level, and
 * whether they may change one there (a link is a change of the document, FR-009). F-006 decides both.
 */
function tabActionsOf(user: UserAccess, record: StoredRecord): { upload: boolean; link: boolean } {
  const ownNewDocument = factsOf("document", { scope: record.scope, sensitivity: record.sensitivity, responsiblePerson: user.hubUserId });
  return { upload: decideAction(user, "create", ownNewDocument).allowed, link: decideAction(user, "edit", ownNewDocument).allowed };
}

/** One row as the contract's DocumentRow gives it: the type with its name, which falls back to the code. */
function documentRowOf(document: ListedDocument, types: ReadonlyMap<string, TypeValue>) {
  const type = types.get(document.documentType) ?? { code: document.documentType, name: document.documentType, retired: false };
  return {
    id: document.id, driveId: document.driveId, itemId: document.itemId, title: document.title, documentType: type,
    documentDate: document.documentDate, sensitivity: document.sensitivity, labelState: document.labelState,
    removal: document.removal, isParent: document.isParent,
  };
}

export async function listRecordDocumentsDoor(services: DocumentDoorServices, call: DocumentDoorCall): Promise<DocumentDoorOutcome> {
  const kind = call.route.kind ?? "";
  const recordId = call.route.recordId ?? "";
  if (!(RECORD_KIND_WORDS as readonly string[]).includes(kind)) return refusedField("table");
  if (!UUID.test(recordId)) return refusedField("recordId");
  const { values, refusal } = checkedQuery(call.query, TAB_PARAMETERS);
  if (refusal) return refusal;
  const asked = tabFiltersOf(values);
  if ("refusal" in asked) return asked.refusal;
  const reader = readerOf(services, call);
  if (!reader || !services.cursorKey) return unavailable;
  const pageSize = pageSizeOf(values.pageSize, await reader.defaultPageSize());
  if (pageSize === undefined) return refusedField("pageSize");

  // The record first, as the user: a record they may not open has no tab, and says nothing about its documents.
  // The seven kind words are also the canonical table names.
  const record = await reader.readOne(kind as TableName, recordId, ["scope", "sensitivity"]);
  if (!record.ok) return problemOfRead(reader, record.failure, "one");
  if (record.value === undefined) return notFound;
  const settings = await readDocumentSettings(reader);
  if (!settings.ok) return problemOfRead(reader, settings.failure, "many");
  const types = typeValuesOf(settings.value);
  const read = await documentsOfRecord(reader, kind as RecordKindWord, recordId, asked.filters.includeRemoved, types);
  if (!read.ok) return problemOfRead(reader, read.failure, "many");

  let matching = inTabOrder(filteredBy(read.value.rows, asked.filters));
  let complete = read.value.complete;
  if (asked.filters.role !== undefined) {
    const personId = kind === "person" ? recordId : undefined;
    const withRole = await documentsWithRole(linkBatchReaderOf(reader), matching.map((row) => row.id), asked.filters.role, personId);
    if (!withRole.ok) return problemOfRead(reader, withRole.failure, "many");
    matching = matching.filter((row) => withRole.value.ids.has(row.id));
    complete = complete && withRole.value.complete;
  }
  const capped = cappedAt500(matching);
  const filterValues = await filterValuesOf(reader, capped.rows, types);
  if (!filterValues.ok) return problemOfRead(reader, filterValues.failure, "many");

  // The cursor is bound to the record, the filters and the page size, so it cannot be replayed on another tab.
  const bound = { door: "record-documents", kind, recordId, ...asked.filters, pageSize };
  let offset = 0;
  if (values.cursor !== undefined) {
    const text = readCursor(services.cursorKey, values.cursor, bound);
    if (text === undefined || !/^\d{1,3}$/.test(text)) return refusedField("cursor");
    offset = Number(text);
  }
  const next = offset + pageSize;
  const nextCursor = next < capped.rows.length ? issueCursor(services.cursorKey, String(next), bound) : undefined;
  return ok({
    rows: capped.rows.slice(offset, next).map((row) => documentRowOf(row, types)),
    total: capped.total,
    complete: complete && capped.complete,
    ...(nextCursor === undefined ? {} : { nextCursor }),
    filterValues: filterValues.value,
    actions: tabActionsOf(await reader.user(), record.value),
  });
}

// ---- GET /api/v1/documents/{driveId}/{itemId}: the document page --------------------------------------------------

/** A drive or item id as the contract allows it: 1 to 128 characters, no slash. */
const ADDRESS_PART = /^[^/]{1,128}$/;

export async function getDocumentDoor(services: DocumentDoorServices, call: DocumentDoorCall): Promise<DocumentDoorOutcome> {
  const driveId = call.route.driveId ?? "";
  const itemId = call.route.itemId ?? "";
  if (!ADDRESS_PART.test(driveId)) return refusedField("driveId");
  if (!ADDRESS_PART.test(itemId)) return refusedField("itemId");
  const { refusal } = checkedQuery(call.query, []);
  if (refusal) return refusal;
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  const document = await findDocument(reader, driveId, itemId);
  if (!document.ok) return problemOfRead(reader, document.failure, "one");
  if (document.value === undefined) return notFound;
  // Whether the store still holds the file, asked as the user: a file that has gone takes Open and Download away.
  const files = services.access.documentStoreFor?.(call.claims, call.requestId);
  if (!files) return unavailable;
  const details = await files.readDocumentDetails({ driveId, itemId });
  if (details.status === "failure" && details.error.category !== "not_found") return problemOfRead(reader, details, "one");
  const view = await documentViewOf(reader, document.value, details.status === "success", services.access.sharePointTenantHost);
  return view.ok ? ok(view.value) : problemOfRead(reader, view.failure, "one");
}

// ---- GET /api/v1/documents/{driveId}/{itemId}/history: the document's history (T091) ------------------------------

/**
 * The history of a document the user may open, newest first, one page at a time. An entry naming a record or person the
 * user may not open is left out and not counted (FR-022, `document-history.ts`). A document they may not open is the
 * one 404. The cursor is bound to the document and the page size.
 */
export async function listDocumentHistoryDoor(services: DocumentDoorServices, call: DocumentDoorCall): Promise<DocumentDoorOutcome> {
  const driveId = call.route.driveId ?? "";
  const itemId = call.route.itemId ?? "";
  if (!ADDRESS_PART.test(driveId)) return refusedField("driveId");
  if (!ADDRESS_PART.test(itemId)) return refusedField("itemId");
  const { values, refusal } = checkedQuery(call.query, ["pageSize", "cursor"]);
  if (refusal) return refusal;
  const reader = readerOf(services, call);
  if (!reader || !services.cursorKey) return unavailable;
  const pageSize = pageSizeOf(values.pageSize, await reader.defaultPageSize());
  if (pageSize === undefined) return refusedField("pageSize");

  const document = await findDocument(reader, driveId, itemId);
  if (!document.ok) return problemOfRead(reader, document.failure, "one");
  if (document.value === undefined) return notFound;
  const history = await visibleHistoryOf(reader, document.value.id);
  if (!history.ok) return problemOfRead(reader, history.failure, "many");

  const bound = { door: "document-history", documentId: document.value.id, pageSize };
  let offset = 0;
  if (values.cursor !== undefined) {
    const text = readCursor(services.cursorKey, values.cursor, bound);
    if (text === undefined || !/^\d{1,6}$/.test(text)) return refusedField("cursor");
    offset = Number(text);
  }
  const next = offset + pageSize;
  const nextCursor = next < history.value.length ? issueCursor(services.cursorKey, String(next), bound) : undefined;
  return ok({ entries: history.value.slice(offset, next), total: history.value.length, ...(nextCursor === undefined ? {} : { nextCursor }) });
}

// ---- GET /api/v1/documents/{driveId}/{itemId}/content: open or download the file ---------------------------------

/**
 * The record is read and decided as the user first; a restricted document's read is logged by that read, before any
 * byte, and a log that cannot be written stops it (log_unavailable). Then the file is downloaded as the user and sent
 * with the safe headers. The hub keeps no copy: the bytes are only passed on (FR-002, FR-006).
 */
export async function openDocumentContentDoor(services: DocumentDoorServices, call: DocumentDoorCall): Promise<DocumentDoorOutcome> {
  const driveId = call.route.driveId ?? "";
  const itemId = call.route.itemId ?? "";
  if (!ADDRESS_PART.test(driveId)) return refusedField("driveId");
  if (!ADDRESS_PART.test(itemId)) return refusedField("itemId");
  const { values, refusal } = checkedQuery(call.query, ["disposition"]);
  if (refusal) return refusal;
  const disposition = values.disposition ?? "attachment";
  if (disposition !== "inline" && disposition !== "attachment") return refusedField("disposition");
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  const document = await findDocument(reader, driveId, itemId);
  if (!document.ok) return problemOfRead(reader, document.failure, "one");
  if (document.value === undefined) return notFound;
  const fileName = typeof document.value.fileName === "string" ? document.value.fileName : "";
  if (!mayServeFile(fileName)) return refusedField("fileName");
  const files = services.access.documentStoreFor?.(call.claims, call.requestId);
  if (!files) return unavailable;
  const content = await files.downloadDocument({ driveId, itemId });
  if (content.status === "failure") {
    if (content.error.category !== "not_found") return problemOfRead(reader, content, "one");
    // The user may open the document, so they are told the file itself is gone, and who to ask (M-22).
    const names = await hubUserNamesOf(reader, [String(document.value.responsiblePerson ?? "")]);
    const responsibleName = names.ok ? names.value(String(document.value.responsiblePerson ?? "")).displayName : undefined;
    return refusedFor("file_missing", { responsibleName });
  }
  return { kind: "file", bytes: content.value.bytes, headers: contentReplyHeaders(fileName, disposition as Disposition, content.value.contentType) };
}

// ---- GET /api/v1/document-settings: the three document settings -------------------------------------------------

/**
 * F-024 T064 (FR-008): the document types, the allowed file types and the retention mapping, each with its version,
 * read fresh on every call. Any user whose roles give F-006 `view` on configuration may read them (every role holds it);
 * a user with none is refused and the refusal logged. Topics are not here: they are F-014 reference values.
 */
export async function getDocumentSettingsDoor(services: DocumentDoorServices, call: DocumentDoorCall): Promise<DocumentDoorOutcome> {
  const { refusal } = checkedQuery(call.query, []);
  if (refusal) return refusal;
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  const user = await reader.user();
  const settingsFailure = reader.settingsStoreFailure();
  if (settingsFailure !== undefined) return problemOfRead(reader, settingsFailure, "one");
  const decision = decideAction(user, "view", factsOf("setting", {}));
  if (!decision.allowed) {
    const logged = await refuse(reader.request, call.route.operation, "view", storeTableOf("setting"), decision);
    return { kind: "problem", problem: { kind: logged.error.category === "log_unavailable" ? "log_unavailable" : "not_allowed" } };
  }
  const rows = await reader.listIn("setting", "key", [...DOCUMENT_SETTING_KEYS], { fields: ["key", "value"] });
  if (!rows.ok) return problemOfRead(reader, rows.failure, "one");
  return ok(settingSlotsOf(rows.value));
}
