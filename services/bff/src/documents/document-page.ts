// F-024 T043 (FR-012, FR-014, FR-020, FR-022; data-model §9; contracts/document-bff.openapi.yaml DocumentPageView): the
// document page, read as the signed-in user.
// - The document is found by its drive and item, as the user; one they may not open is not found.
// - The parent ("Stored with") and every linked record and person are read as the user too. One the user may not open
//   is left out and not counted, so each heading's count is the entries shown (FR-012, FR-022).
// - The actions come from F-006's decisions on this document; a soft-deleted or archived document takes no change.
// - `editAddress` is null and Edit in Microsoft 365 is off until T084 decides them.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { decideAction, type UserAccess } from "../../../../packages/access-model";
import type { TableName } from "../../../../packages/canonical-model/types";
import { factsOf } from "../access/record-facts";
import { recordDoorFieldsOf } from "../records/record-door-fields";
import { hubUserNamesOf } from "../register/register-facts";
import type { RegisterReader } from "../register/register-reads";
import type { HubUserRef } from "../register/register-views";
import type { ReadResult } from "../register/visible-organisation";
import { rolesOf, type RoleRef } from "../risks/risk-reference";
import { kindWordOfTable, type RecordKindWord } from "./document-kinds";
import { readDocumentSettings } from "./document-settings";
import { mayRemoveDocument } from "./removal-rights";
import { editAddressOf } from "./edit-address";
import { typeValuesOf, type TypeValue } from "./record-documents";

export const PAGE_DOCUMENT_FIELDS = [
  "title", "documentType", "documentDate", "driveId", "driveItemId", "url", "responsiblePerson", "sensitivityLabel", "retentionLabel",
  "labelState", "fileName", "fileSize", "parentTable", "parentRecord", "removal", "scope", "sensitivity", "state",
];
/** The most linked records or people one page shows (the contract's maxItems). */
const MOST_LINKS = 200;

const textOf = (value: unknown) => (typeof value === "string" ? value : "");

export interface RecordRef { table: RecordKindWord; recordId: string; title: string }
export interface DocumentActions {
  open: boolean; download: boolean; editInMicrosoft365: boolean; change: boolean; link: boolean;
  handOver: boolean; softDelete: boolean; archive: boolean; retryLabel: boolean;
}

/** The document at a drive and item that the user may open, or undefined when there is none for them. */
export async function findDocument(reader: RegisterReader, driveId: string, itemId: string): Promise<ReadResult<StoredRecord | undefined>> {
  const read = await reader.listAll("document", {
    where: { driveId, driveItemId: itemId }, fields: PAGE_DOCUMENT_FIELDS, expandTopics: true, includeArchived: true, pageSize: 2,
  }, 1);
  if (!read.ok) return read;
  return { ok: true, value: read.value.rows[0] };
}

/** One record as the user may see it, with its title; undefined when they may not open it or it is not a record kind. */
async function recordRefOf(reader: RegisterReader, storeTable: string, recordId: string): Promise<ReadResult<RecordRef | undefined>> {
  const kind = kindWordOfTable(storeTable);
  const titleField = kind === undefined ? undefined : recordDoorFieldsOf(kind)?.nameField;
  if (kind === undefined || titleField === undefined || recordId === "") return { ok: true, value: undefined };
  // The seven kind words are also the canonical table names.
  const read = await reader.readOne(kind as TableName, recordId, [titleField]);
  if (!read.ok) return read;
  return { ok: true, value: read.value === undefined ? undefined : { table: kind, recordId, title: textOf(read.value[titleField]).slice(0, 200) } };
}

/** The parent and the active record links the user may open; the parent first, marked, with no link id. */
async function linkedRecordsOf(reader: RegisterReader, document: StoredRecord) {
  const parent = await recordRefOf(reader, textOf(document.parentTable), textOf(document.parentRecord));
  if (!parent.ok) return parent;
  const links = await reader.listAll("document-link", { where: { document: document.id }, fields: ["linkedTable", "linkedRecord"], pageSize: 100 }, 2);
  if (!links.ok) return links;
  const entries: Array<{ linkId: string | null; version?: string; isParent: boolean; record: RecordRef }> = [];
  if (parent.value) entries.push({ linkId: null, isParent: true, record: parent.value });
  for (const link of links.value.rows) {
    const record = await recordRefOf(reader, textOf(link.linkedTable), textOf(link.linkedRecord));
    if (!record.ok) return record;
    if (record.value) entries.push({ linkId: link.id, version: link.version, isParent: false, record: record.value });
  }
  return { ok: true as const, value: { storedWith: parent.value ?? null, entries: entries.slice(0, MOST_LINKS) } };
}

/** The person links the user may open, each with its role; a retired role still shows, marked retired. */
async function linkedPeopleOf(reader: RegisterReader, documentId: string) {
  const links = await reader.listAll("link", { where: { artefact: documentId }, fields: ["person", "role"], pageSize: 100 }, 2);
  if (!links.ok) return links;
  if (links.value.rows.length === 0) return { ok: true as const, value: [] };
  const roles = await rolesOf(reader);
  if (!roles.ok) return roles;
  const roleById = new Map<string, RoleRef>(roles.value.map((role) => [role.id, role]));
  const entries = [];
  for (const link of links.value.rows) {
    const person = await recordRefOf(reader, "contact", textOf(link.person));
    if (!person.ok) return person;
    const role = roleById.get(textOf(link.role));
    if (person.value && role) entries.push({ linkId: link.id, version: link.version ?? "", person: person.value, role: { id: role.id, name: role.name, side: role.side, retired: role.retired } });
  }
  return { ok: true as const, value: entries.slice(0, MOST_LINKS) };
}

/**
 * What the user may do on this document, from F-006's decisions (T043). Open and Download are offered only when the
 * document store still holds the file (`fileFound`). Edit in Microsoft 365 is set by the page view, which alone knows
 * the edit address (T084).
 */
export function documentActionsOf(user: UserAccess, document: StoredRecord, fileFound: boolean): DocumentActions {
  const facts = factsOf("document", document);
  const removed = document.removal === "soft-deleted" || document.removal === "archived";
  const mayChange = !removed && decideAction(user, "edit", facts).allowed;
  return {
    open: fileFound, download: fileFound, editInMicrosoft365: false,
    change: mayChange, link: mayChange, handOver: mayChange,
    softDelete: !removed && mayRemoveDocument(user, "soft-delete", facts),
    archive: !removed && mayRemoveDocument(user, "archive", facts),
    retryLabel: mayChange && document.labelState !== "applied",
  };
}

const stateOf = (document: StoredRecord): "active" | "soft-deleted" | "archived" =>
  (document.removal === "soft-deleted" || document.removal === "archived" ? document.removal : "active");

function typeOf(code: string, types: ReadonlyMap<string, TypeValue>): TypeValue {
  return types.get(code) ?? { code, name: code, retired: false };
}

/** The extension of a file name, lower case; empty when it has none. */
const extensionOf = (fileName: string) => (fileName.includes(".") ? fileName.slice(fileName.lastIndexOf(".") + 1).toLowerCase() : "");

/**
 * What the upload door already knows of a document it has just made: the parent it read as the user, and that the
 * document has no record links and no people yet. The page then reads neither again (NFR-PERF-02).
 */
export interface JustUploaded { storedWith: RecordRef }

/** The links of a document just uploaded: its parent only, and no people. */
function linksOfJustUploaded({ storedWith }: JustUploaded) {
  return {
    records: { ok: true as const, value: { storedWith, entries: [{ linkId: null, isParent: true, record: storedWith }] } },
    people: { ok: true as const, value: [] },
  };
}

/**
 * The page view of a document the user may open (DocumentPageView).
 * @param tenantHost the client tenant's SharePoint host, a setting; none in simulated mode, so no edit address (T084)
 * @param justUploaded given only by the upload door, for the document it has just made
 */
export async function documentViewOf(reader: RegisterReader, document: StoredRecord, fileFound: boolean, tenantHost?: string, justUploaded?: JustUploaded) {
  const settings = await readDocumentSettings(reader);
  if (!settings.ok) return settings;
  const types = typeValuesOf(settings.value);
  const known = justUploaded === undefined ? undefined : linksOfJustUploaded(justUploaded);
  const records = known?.records ?? await linkedRecordsOf(reader, document);
  if (!records.ok) return records;
  const people = known?.people ?? await linkedPeopleOf(reader, document.id);
  if (!people.ok) return people;
  const responsibleId = textOf(document.responsiblePerson);
  const names = await hubUserNamesOf(reader, responsibleId === "" ? [] : [responsibleId]);
  if (!names.ok) return names;
  const responsiblePerson: HubUserRef = names.value(responsibleId);
  const documentType = typeOf(textOf(document.documentType), types);
  const documentDate = textOf(document.documentDate).slice(0, 10);
  const applied = document.labelState === "applied";
  const topics = (Array.isArray(document.topics) ? document.topics as StoredRecord[] : [])
    .map((topic) => ({ id: topic.id, name: textOf(topic.name), retired: topic.active === false }));
  const actions = documentActionsOf(await reader.user(), document, fileFound);
  const fileType = settings.value?.fileTypes.find((candidate) => candidate.extension === extensionOf(textOf(document.fileName)));
  // FR-016: only for a user who may change the document (the same F-006 decision as "change"), and never a fallback.
  const editAddress = editAddressOf({
    storedAddress: textOf(document.url), editableFileType: fileType?.editInMicrosoft365 === true,
    mayEdit: actions.change, removed: stateOf(document) !== "active",
  }, tenantHost);
  return {
    ok: true as const,
    value: {
      id: document.id, driveId: textOf(document.driveId), itemId: textOf(document.driveItemId), version: document.version ?? "",
      state: stateOf(document), sensitivity: textOf(document.sensitivity),
      highlights: { documentType, documentDate, storedWith: records.value.storedWith, responsiblePerson },
      details: {
        title: textOf(document.title), documentType, documentDate, topics,
        fileName: textOf(document.fileName), fileSize: typeof document.fileSize === "number" ? document.fileSize : 0,
      },
      labels: {
        labelState: applied ? "applied" : "not_applied",
        // A label that was not applied is never named, to anyone (FR-003, M-02).
        sensitivityLabel: applied ? textOf(document.sensitivityLabel) || null : null,
        retentionLabel: applied ? textOf(document.retentionLabel) || null : null,
      },
      linkedRecords: records.value.entries, linkedRecordsCount: records.value.entries.length,
      linkedPeople: people.value, linkedPeopleCount: people.value.length,
      actions: { ...actions, editInMicrosoft365: editAddress !== null },
      editAddress,
    },
  };
}
