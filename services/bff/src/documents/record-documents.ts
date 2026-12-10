// F-024 T037, T042 (FR-011, FR-013, FR-022; research R-12, data-model §8): the one definition of "the documents linked to a
// record", read as the signed-in user, and what a Documents tab does with them: order, filters, the 500 cap, counts and
// filter values. The first half is plain functions over rows (unit-tested); the second half reads the rows.
// - A document belongs to a tab when the record is its parent, when it has an active record link to the record, and for
//   a person when it has a person link to them. An organisation also takes those of its people and of its units.
// - Documents being moved are never listed; soft-deleted and archived ones only when `includeRemoved` is true.
// - Every row is read as the user (F-006), so total and filter values are worked out over rows the user may open only.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { TableName } from "../../../../packages/canonical-model/types";
import { onceEach, STORE_PAGE_SIZE, type RegisterReader } from "../register/register-reads";
import { rollUpOf } from "../register/roll-up";
import type { ReadResult } from "../register/visible-organisation";
import { rolesOf } from "../risks/risk-reference";
import type { RecordKindWord } from "./document-kinds";
import { readDocumentSettings, type DocumentSettings } from "./document-settings";

/** A tab shows at most this many documents. One more is read, so a tab can say "more than 500" (complete false). */
export const TAB_LIMIT = 500;
/** The most pages of 100 one read of a tab's documents takes: 500 and the one more. */
const PAGES_FOR_DOCUMENTS = 6;
const PAGES_FOR_LINKS = 2;
/** Person links are asked for 100 documents at a time (`whereIn artefact`; F-023 B4 pattern). */
export const ROLE_BATCH_SIZE = 100;
const MOST_FILTER_VALUES = { types: 40, topics: 200, roles: 200 } as const;

export interface TopicValue { id: string; name: string; retired: boolean }
export interface TypeValue { code: string; name: string; retired: boolean }

/** One document as a tab lists it, before the user's filters. */
export interface ListedDocument {
  id: string;
  driveId: string;
  itemId: string;
  title: string;
  documentType: string;
  /** `YYYY-MM-DD`. */
  documentDate: string;
  sensitivity: string;
  labelState: "applied" | "not_applied";
  removal: "soft-deleted" | "archived" | null;
  /** The record the tab belongs to is this document's parent. */
  isParent: boolean;
  topics: TopicValue[];
}

export interface TabFilters {
  type?: string;
  topic?: string;
  role?: string;
  from?: string;
  to?: string;
  q?: string;
  includeRemoved: boolean;
}

// ---- plain functions over rows ------------------------------------------------------------------------------------------

/** Document date newest first, then title, then id: the order every Documents tab uses (DEC-F024-13). */
export function inTabOrder<Row extends Pick<ListedDocument, "id" | "title" | "documentDate">>(rows: readonly Row[]): Row[] {
  return [...rows].sort((first, second) =>
    second.documentDate.localeCompare(first.documentDate) || first.title.localeCompare(second.title) || first.id.localeCompare(second.id));
}

/** Whether every word of the search is in the title, ignoring case. Only the title is read: never a file's content (FR-006). */
export function titleMatches(title: string, search: string): boolean {
  const lowered = title.toLowerCase();
  return search.toLowerCase().split(/\s+/).filter((word) => word !== "").every((word) => lowered.includes(word));
}

/** The user's filters except the role, which needs the person links and is applied by `documentsWithRole`. */
export function filteredBy(rows: readonly ListedDocument[], filters: TabFilters): ListedDocument[] {
  return rows.filter((row) =>
    (filters.includeRemoved || row.removal === null)
    && (filters.type === undefined || row.documentType === filters.type)
    && (filters.topic === undefined || row.topics.some((topic) => topic.id === filters.topic))
    && (filters.from === undefined || row.documentDate >= filters.from)
    && (filters.to === undefined || row.documentDate <= filters.to)
    && (filters.q === undefined || titleMatches(row.title, filters.q)));
}

/**
 * The first 500 rows of an ordered list, how many of them there are, and whether nothing was cut. The total counts the
 * returned rows only, so it never goes above the contract's maximum of 500; `complete: false` says there were more.
 */
export function cappedAt500<Row>(ordered: readonly Row[]): { rows: Row[]; total: number; complete: boolean } {
  const rows = ordered.slice(0, TAB_LIMIT);
  return { rows, total: rows.length, complete: ordered.length <= TAB_LIMIT };
}

/** One batch of person links: the artefact (document id) and role of each, and whether the batch was read whole. */
export interface LinkBatch { links: ReadonlyArray<{ artefact: string; role: string | null }>; complete: boolean }
export type ReadLinkBatch = (documentIds: string[]) => Promise<ReadResult<LinkBatch>>;

/**
 * The documents among `documentIds` that hold a person link with `roleId`, asking for 100 documents a call. A batch the
 * store cut short makes the answer incomplete: a document may be missing from the result for that reason alone.
 */
export async function documentsWithRole(readBatch: ReadLinkBatch, documentIds: readonly string[], roleId: string): Promise<ReadResult<{ ids: Set<string>; complete: boolean }>> {
  const ids = new Set<string>();
  let complete = true;
  for (let start = 0; start < documentIds.length; start += ROLE_BATCH_SIZE) {
    const batch = await readBatch(documentIds.slice(start, start + ROLE_BATCH_SIZE));
    if (!batch.ok) return batch;
    for (const link of batch.value.links) if (link.role === roleId) ids.add(link.artefact);
    complete = complete && batch.value.complete;
  }
  return { ok: true, value: { ids, complete } };
}

// ---- reads ------------------------------------------------------------------------------------------------------------

export const TAB_DOCUMENT_FIELDS = [
  "title", "documentType", "documentDate", "driveId", "driveItemId", "labelState", "removal", "parentTable", "parentRecord", "scope", "sensitivity", "state",
];

const textOf = (value: unknown) => (typeof value === "string" ? value : "");

/** The documents a record's tab holds, before the user's filters, and the person links of those documents. */
export interface TabDocuments {
  rows: ListedDocument[];
  /** False when a read stopped before the end, so more documents may exist than were read. */
  complete: boolean;
}

function typeValuesOf(settings: DocumentSettings | null): Map<string, TypeValue> {
  return new Map((settings?.types ?? []).map((type) => [type.code, { code: type.code, name: type.name, retired: !type.active }]));
}

/** A stored document as a tab lists it. A code the settings no longer hold is shown by its code, not hidden. */
export function listedDocumentOf(row: StoredRecord, recordId: string, types: ReadonlyMap<string, TypeValue>): ListedDocument {
  const code = textOf(row.documentType);
  const removal = row.removal === "soft-deleted" || row.removal === "archived" ? row.removal : null;
  return {
    id: row.id, driveId: textOf(row.driveId), itemId: textOf(row.driveItemId), title: textOf(row.title),
    documentType: code, documentDate: textOf(row.documentDate).slice(0, 10), sensitivity: textOf(row.sensitivity),
    labelState: row.labelState === "applied" ? "applied" : "not_applied", removal, isParent: row.parentRecord === recordId,
    topics: (Array.isArray(row.topics) ? row.topics as StoredRecord[] : []).map((topic) => ({ id: topic.id, name: textOf(topic.name), retired: topic.active === false })),
  };
}

/** The ids of the documents that held moves name: they are left out of every list and count (FR-020). */
async function movingDocumentIds(reader: RegisterReader): Promise<ReadResult<Set<string>>> {
  const held = await reader.listAll("incomplete-move", { where: { state: "held" }, fields: ["documentId", "state"] }, 1);
  if (!held.ok) return held;
  return { ok: true, value: new Set(held.value.rows.map((row) => textOf(row.documentId))) };
}

/** The ids of documents named by active record links to any of the given records. */
async function linkedDocumentIds(reader: RegisterReader, recordIds: readonly string[]): Promise<ReadResult<{ ids: string[]; complete: boolean }>> {
  const links = await reader.listAll("document-link", { whereIn: { field: "linkedRecord", values: [...recordIds].slice(0, STORE_PAGE_SIZE) }, fields: ["document", "linkedRecord"] }, PAGES_FOR_LINKS);
  if (!links.ok) return links;
  return { ok: true, value: { ids: links.value.rows.map((row) => textOf(row.document)), complete: links.value.complete } };
}

/** The artefact ids of the person links of the given people (the artefacts are documents, commitments and so on). */
async function artefactsOfPeople(reader: RegisterReader, personIds: readonly string[]): Promise<ReadResult<{ ids: string[]; complete: boolean }>> {
  const links = await reader.listIn("link", "person", personIds, { fields: ["person", "artefact"], pageSize: STORE_PAGE_SIZE });
  if (!links.ok) return links;
  return { ok: true, value: { ids: links.value.map((row) => textOf(row.artefact)), complete: true } };
}

/**
 * Every document of a record's tab the user may open, with no filter applied, and whether all were read. `recordTable` is
 * the store table of the record and `kind` its word. The record itself must already have been read as the user.
 */
export async function documentsOfRecord(
  reader: RegisterReader, kind: RecordKindWord, recordTable: TableName, recordId: string, includeRemoved: boolean,
): Promise<ReadResult<TabDocuments>> {
  const settings = await readDocumentSettings(reader);
  if (!settings.ok) return settings;
  const types = typeValuesOf(settings.value);
  // The records whose documents count: the record, and for an organisation its units; the people whose links count.
  let recordIds = [recordId];
  let peopleIds: string[] = kind === "person" ? [recordId] : [];
  let complete = true;
  if (kind === "organisation") {
    const roll = await rollUpOf(reader, recordId, 3);
    if (!roll.ok) return roll;
    recordIds = [recordId, ...roll.value.units.map((unit) => unit.id)];
    peopleIds = roll.value.people;
    complete = roll.value.complete;
  }
  const parented = await reader.listAll("document", {
    whereIn: { field: "parentRecord", values: recordIds.slice(0, STORE_PAGE_SIZE) }, fields: TAB_DOCUMENT_FIELDS, expandTopics: true, includeArchived: includeRemoved,
  }, PAGES_FOR_DOCUMENTS);
  if (!parented.ok) return parented;
  const recordLinked = await linkedDocumentIds(reader, recordIds);
  if (!recordLinked.ok) return recordLinked;
  const personLinked = peopleIds.length === 0 ? { ok: true as const, value: { ids: [], complete: true } } : await artefactsOfPeople(reader, peopleIds);
  if (!personLinked.ok) return personLinked;
  const known = new Set(parented.value.rows.map((row) => row.id));
  const others = [...new Set([...recordLinked.value.ids, ...personLinked.value.ids])].filter((id) => id !== "" && !known.has(id));
  const linkedRead = others.length === 0
    ? { ok: true as const, value: [] as StoredRecord[] }
    : await reader.listIn("document", "id", others, { fields: TAB_DOCUMENT_FIELDS, expandTopics: true, includeArchived: includeRemoved });
  if (!linkedRead.ok) return linkedRead;
  const linkedRows = linkedRead.value;
  const moving = await movingDocumentIds(reader);
  if (!moving.ok) return moving;
  const rows = onceEach([...parented.value.rows, ...linkedRows])
    .filter((row) => !moving.value.has(row.id))
    .map((row) => listedDocumentOf(row, recordId, types));
  complete = complete && parented.value.complete && recordLinked.value.complete && personLinked.value.complete;
  return { ok: true, value: { rows, complete } };
}

/** The person links of up to 100 documents, read as the user, for the role filter and the role filter values. */
export function linkBatchReaderOf(reader: RegisterReader): ReadLinkBatch {
  return async (documentIds) => {
    const read = await reader.listAll("link", { whereIn: { field: "artefact", values: documentIds }, fields: ["person", "artefact", "role"], pageSize: STORE_PAGE_SIZE }, PAGES_FOR_LINKS);
    if (!read.ok) return read;
    return { ok: true, value: { links: read.value.rows.map((row) => ({ artefact: textOf(row.artefact), role: typeof row.role === "string" ? row.role : null })), complete: read.value.complete } };
  };
}

/** The filter values a tab offers: the types, topics and roles found on the documents the user may open (FR-013). */
export async function filterValuesOf(reader: RegisterReader, rows: readonly ListedDocument[]): Promise<ReadResult<{
  types: TypeValue[]; topics: TopicValue[]; roles: Array<{ id: string; name: string; retired: boolean }>;
}>> {
  const settings = await readDocumentSettings(reader);
  if (!settings.ok) return settings;
  const named = typeValuesOf(settings.value);
  const found = [...new Set(rows.map((row) => row.documentType))];
  const types = found.map((code) => named.get(code) ?? { code, name: code, retired: false }).sort((first, second) => first.name.localeCompare(second.name));
  const topics = new Map<string, TopicValue>();
  for (const row of rows) for (const topic of row.topics) topics.set(topic.id, topic);
  const batch = await linkBatchReaderOf(reader)(rows.map((row) => row.id).slice(0, ROLE_BATCH_SIZE));
  if (!batch.ok) return batch;
  const heldRoles = new Set(batch.value.links.flatMap((link) => (link.role === null ? [] : [link.role])));
  const roleNames = heldRoles.size === 0 ? { ok: true as const, value: [] } : await rolesOf(reader);
  if (!roleNames.ok) return roleNames;
  return {
    ok: true,
    value: {
      types: types.slice(0, MOST_FILTER_VALUES.types),
      topics: [...topics.values()].sort((first, second) => first.name.localeCompare(second.name) || first.id.localeCompare(second.id)).slice(0, MOST_FILTER_VALUES.topics),
      roles: roleNames.value.filter((role) => heldRoles.has(role.id)).map(({ id, name, retired }) => ({ id, name, retired })).slice(0, MOST_FILTER_VALUES.roles),
    },
  };
}
