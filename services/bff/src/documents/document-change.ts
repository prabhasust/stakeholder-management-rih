// F-024 T080 (FR-007, FR-018, FR-021; data-model §5, §6): changing a document's title, type, date or topics.
// - Only the fields sent change; at least one is sent.
// - A new type or topic must be on its list and in use; a retired one the document already holds may be kept.
// - Each field whose value really changes gets one `changed` history row with its earlier and new value, written in the
//   same change set as the change itself.
// These are pure functions: the door (`api/document-write-doors.ts`) reads what they need as the user.
import type { ChangeSetWrite, RecordFields, StoredRecord } from "../../../../connectors/record-store/port";
import { UUID } from "../api/document-door-call";
import type { DocumentRefusal } from "../api/document-problems";
import { historyWrite } from "./document-history";
import type { DocumentSettings } from "./document-settings";

const CHANGE_FIELDS = ["title", "documentType", "documentDate", "topics"] as const;
const MOST_TITLE_CHARACTERS = 200;
const MOST_TYPE_CHARACTERS = 100;
const MOST_TOPICS = 20;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** A change as the body asks for it: each field present only when it was sent. Topic ids are lower case. */
export interface DocumentChange {
  title?: string;
  documentType?: string;
  documentDate?: string;
  topicIds?: string[];
}

/** A refusal of the change: one of the document refusals, or a plain bad request naming the field. */
export type ChangeRefusal = { reason: DocumentRefusal | "bad_request"; field: string };
type ListRefusal = { reason: DocumentRefusal; field: string };

/** The body against the contract's DocumentChange, or the field at fault. */
export function documentChangeOf(body: unknown): { ok: true; value: DocumentChange } | { ok: false; refusal: ChangeRefusal } {
  const badRequest = (field: string) => ({ ok: false as const, refusal: { reason: "bad_request" as const, field } });
  const missing = (field: string) => ({ ok: false as const, refusal: { reason: "required_missing" as const, field } });
  if (typeof body !== "object" || body === null || Array.isArray(body)) return badRequest("body");
  const fields = body as Record<string, unknown>;
  // A field the contract does not have is refused by name: it could be an attempt to change the owner or the level.
  const unknown = Object.keys(fields).find((name) => !(CHANGE_FIELDS as readonly string[]).includes(name));
  if (unknown !== undefined) return badRequest(unknown.slice(0, 60));
  if (Object.keys(fields).length === 0) return badRequest("body");

  const change: DocumentChange = {};
  if ("title" in fields) {
    if (typeof fields.title !== "string" || fields.title.length > MOST_TITLE_CHARACTERS) return badRequest("title");
    if (fields.title.trim() === "") return missing("title");
    change.title = fields.title;
  }
  if ("documentType" in fields) {
    if (typeof fields.documentType !== "string" || fields.documentType.length > MOST_TYPE_CHARACTERS) return badRequest("documentType");
    if (fields.documentType.trim() === "") return missing("documentType");
    change.documentType = fields.documentType;
  }
  if ("documentDate" in fields) {
    // A date that is not a real calendar date counts as missing, as for an upload.
    const date = fields.documentDate;
    if (typeof date !== "string" || !ISO_DATE.test(date) || Number.isNaN(Date.parse(date))) return missing("documentDate");
    change.documentDate = date;
  }
  if ("topics" in fields) {
    const topics = fields.topics;
    if (!Array.isArray(topics) || topics.length > MOST_TOPICS || new Set(topics).size !== topics.length
      || !topics.every((topic) => typeof topic === "string" && UUID.test(topic))) return badRequest("topics");
    change.topicIds = (topics as string[]).map((topic) => topic.toLowerCase());
  }
  return { ok: true, value: change };
}

/** What the document holds now, as the change compares it. */
export interface HeldValues {
  title: string;
  documentType: string;
  documentDate: string;
  topicIds: string[];
}

export function heldValuesOf(row: StoredRecord): HeldValues {
  const topics = Array.isArray(row.topics) ? row.topics as StoredRecord[] : [];
  return {
    title: String(row.title ?? ""),
    documentType: String(row.documentType ?? ""),
    documentDate: String(row.documentDate ?? "").slice(0, 10),
    topicIds: topics.map((topic) => topic.id.toLowerCase()),
  };
}

/**
 * The type and topics against their lists. `settings` is null when the document settings cannot be read; it is only
 * needed for a new type. `topics` are the topics the change names, as the store holds them (a missing one is unknown).
 */
export function checkChangeAgainstLists(
  change: DocumentChange, held: HeldValues, settings: DocumentSettings | null, topics: ReadonlyArray<{ id: string; active: boolean }>,
): ListRefusal | undefined {
  if (change.documentType !== undefined && change.documentType !== held.documentType) {
    if (!settings) return { reason: "no_document_settings", field: "documentType" };
    const type = settings.types.find((candidate) => candidate.code === change.documentType);
    if (!type) return { reason: "not_on_list", field: "documentType" };
    if (!type.active) return { reason: "retired_value", field: "documentType" };
  }
  for (const topicId of change.topicIds ?? []) {
    const topic = topics.find((candidate) => candidate.id === topicId);
    if (!topic) return { reason: "not_on_list", field: "topics" };
    if (!topic.active && !held.topicIds.includes(topicId)) return { reason: "retired_value", field: "topics" };
  }
  return undefined;
}

const sameTopics = (one: readonly string[], other: readonly string[]) => one.length === other.length && one.every((id) => other.includes(id));
/** A list of topics as a history value: the ids joined by commas, or nothing for none. */
const topicsText = (ids: readonly string[]) => (ids.length === 0 ? null : ids.join(","));

/**
 * The writes of one change: the record's changed fields, its topics added and taken away, and one `changed` history row
 * for each field whose value really changes. Empty when nothing changes.
 */
export function documentChangeWrites(row: StoredRecord, change: DocumentChange, actedBy: string, actedOn: Date): ChangeSetWrite[] {
  const held = heldValuesOf(row);
  const version = String(row.version);
  const fieldChanges: RecordFields = {};
  const history: ChangeSetWrite[] = [];
  const record = (field: "title" | "documentType" | "documentDate", to: string | undefined) => {
    if (to === undefined || to === held[field]) return;
    fieldChanges[field] = to;
    history.push(historyWrite(row.id, version, { action: "changed", field, fromValue: held[field], toValue: to }, actedBy, actedOn));
  };
  record("title", change.title);
  record("documentType", change.documentType);
  record("documentDate", change.documentDate);

  const topicWrites: ChangeSetWrite[] = [];
  if (change.topicIds !== undefined && !sameTopics(change.topicIds, held.topicIds)) {
    const added = change.topicIds.filter((id) => !held.topicIds.includes(id));
    const removed = held.topicIds.filter((id) => !change.topicIds!.includes(id));
    topicWrites.push(
      ...added.map((targetId): ChangeSetWrite => ({ action: "associate", table: "document", id: row.id, relationship: "documentTopics", targetId })),
      ...removed.map((targetId): ChangeSetWrite => ({ action: "disassociate", table: "document", id: row.id, relationship: "documentTopics", targetId })),
    );
    history.push(historyWrite(row.id, version, {
      action: "changed", field: "topics", fromValue: topicsText(held.topicIds), toValue: topicsText(change.topicIds),
    }, actedBy, actedOn));
  }
  if (history.length === 0) return [];
  // The record itself is always updated on the version sent, so a change of topics alone still checks the version.
  return [{ action: "update", table: "document", id: row.id, version, changes: fieldChanges }, ...topicWrites, ...history];
}
