// F-035 T040 (FR-003, FR-004, FR-007, FR-010, FR-011, FR-019, FR-020; data-model.md section 3): turns the entries of one page into
// the `FeedItem`s the contract describes. Nothing here is stored. An entry whose record (or related record) the caller may not
// open is left out, as the item-access rules say. Names come from the records as the caller read them; the only words of a
// record that reach an item are its name or title and an interaction's type and subject. Field names are filtered again here
// (R-12): an `opinion` field is dropped even if an old entry holds one, and no value of any field is ever read for the feed.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { loadTableSchema } from "../../../../packages/canonical-model/schemas";
import type { Sensitivity } from "../../../../packages/access-model";
import { buildTrustFacts, type WhoCanSeeResolver } from "../records/trust-facts";
import { interactionTypesOf, typeRefOf } from "../interactions/interaction-types";
import { hubUserNamesOf } from "../register/register-facts";
import type { RegisterReader } from "../register/register-reads";
import { personNameOf, type HubUserRef } from "../register/register-views";
import type { ReadResult } from "../register/visible-organisation";
import { TimelineReadFailure } from "../timeline/entry-kinds";
import { showableNames } from "./activity-writes";
import type { FeedEntry } from "./feed-sources";
import { levelOfEntry, recordKey, relatedOf, type ItemRecords, type ItemTable } from "./item-access";
import { mentionRecipientsOf, notedViewOf, type NotedRow } from "./noted-views";

/** The path of each kind of record, as the screens route it (the answer key's links are the same). */
export const PATH_OF: Record<ItemTable, (id: string) => string> = {
  person: (id) => `/stakeholders/people/${id}`, organisation: (id) => `/stakeholders/organisations/${id}`,
  issue: (id) => `/issues/${id}`, commitment: (id) => `/my-commitments/${id}`, interaction: (id) => `/interactions/${id}`,
};
const FOLLOWABLE: readonly string[] = ["person", "organisation", "issue"];

export interface FeedContext {
  reader: RegisterReader;
  /** The signed-in user. */
  me: string;
  followed: ReadonlySet<string>;
  whoCanSee: WhoCanSeeResolver;
  /** Whether a colleague may open a record, decided from the groups the directory read gave (F-014 `accessOfNamedUser`). */
  mayColleagueOpen(colleague: string, table: ItemTable, row: StoredRecord): boolean;
}

export interface FeedItem {
  itemKind: string;
  id: string;
  occurredOn: string;
  actor: { kind: "person" | "you" | "system"; ref?: HubUserRef };
  change: string | null;
  details: Record<string, unknown>;
  record: { kind: string; id: string; name: string; path: string };
  sensitivity: Sensitivity;
  trust: unknown;
  reasons: string[];
  follow: { offered: boolean; following: boolean } | null;
  mayNote: boolean;
  myMark: { notedOn: string } | null;
  notedBy: Array<{ colleague: HubUserRef; notedOn: string }> | null;
  mention: { author?: HubUserRef; recipients?: Array<{ colleague: HubUserRef; notedOn: string | null }> } | null;
}

const text = (value: unknown): string => (typeof value === "string" ? value : "");

/** A record's name or title as read by the caller. */
export function nameOf(table: ItemTable, row: StoredRecord): string {
  if (table === "person") return personNameOf(row);
  return text(table === "organisation" ? row.name : table === "interaction" ? row.subject : row.title);
}

/** The hub user ids an entry names. */
function hubUsersOf(entry: FeedEntry): string[] {
  const { row } = entry;
  const ids = [text(row.actor), text(row.actedBy), text(row.author), text(row.recipient), text(row.person)];
  if (entry.change === "owner-changed") ids.push(text(row.toValue));
  for (const sent of entry.sentRows ?? []) ids.push(text(sent.recipient));
  return ids.filter((id) => id !== "");
}

const NOTED_FIELDS = ["notedBy", "itemAuthor", "itemKind", "itemId", "noted", "notedOn"];

/** The noted marks of these items that the store returns to the caller (party-only rows: their own, and those on their items). */
async function notedMarksOf(reader: RegisterReader, itemIds: readonly string[]): Promise<ReadResult<NotedRow[]>> {
  if (itemIds.length === 0) return { ok: true, value: [] };
  const read = await reader.listIn("noted-mark", "itemId", itemIds, { fields: NOTED_FIELDS });
  if (!read.ok) return read;
  return {
    ok: true,
    value: read.value.map((row) => ({
      notedBy: text(row.notedBy), itemAuthor: typeof row.itemAuthor === "string" ? row.itemAuthor : null, itemKind: text(row.itemKind),
      itemId: text(row.itemId), noted: row.noted === true, notedOn: text(row.notedOn),
    })),
  };
}

/** The interaction types, or the failure of the read that gave them. */
async function interactionTypes(reader: RegisterReader, needed: boolean): Promise<ReadResult<Awaited<ReturnType<typeof interactionTypesOf>> | undefined>> {
  if (!needed) return { ok: true, value: undefined };
  try {
    return { ok: true, value: await interactionTypesOf(reader) };
  } catch (error) {
    if (error instanceof TimelineReadFailure) return { ok: false, failure: error.failure };
    throw error;
  }
}

/** The feed items of these entries, in their order. Entries the caller may not see are left out. */
export async function feedItemsOf(ctx: FeedContext, entries: readonly FeedEntry[], records: ItemRecords): Promise<ReadResult<FeedItem[]>> {
  const levels = new Map<FeedEntry, Sensitivity>();
  for (const entry of entries) {
    const level = levelOfEntry(entry, records);
    if (level !== undefined) levels.set(entry, level);
  }
  const visible = entries.filter((entry) => levels.has(entry));

  const names = await hubUserNamesOf(ctx.reader, [...new Set(visible.flatMap(hubUsersOf))]);
  if (!names.ok) return names;
  const types = await interactionTypes(ctx.reader, visible.some((entry) => relatedOf(entry)?.table === "interaction"));
  if (!types.ok) return types;
  const markedIds = visible.flatMap((entry) => (entry.sentRows ?? [entry.row]).map((row) => row.id)).concat(visible.map((entry) => entry.id));
  const marks = await notedMarksOf(ctx.reader, [...new Set(markedIds)]);
  if (!marks.ok) return marks;

  const refOf = names.value;
  const items = visible.map((entry): FeedItem => {
    const table = entry.record.table;
    const record = records.get(recordKey(table, entry.record.id))!;
    const { row } = entry;
    const isMention = entry.itemKind === "mention";
    const isSent = entry.sentRows !== undefined;

    const actorId = isMention ? (isSent ? ctx.me : text(row.author)) : entry.itemKind === "commitment-change" ? text(row.actedBy) : text(row.actor);
    const actor: FeedItem["actor"] = actorId === "" ? { kind: "system" }
      : actorId === ctx.me ? { kind: "you" }
        : { kind: "person", ref: { id: actorId, displayName: text(row.actorName) || text(row.authorName) || refOf(actorId).displayName } };

    const related = relatedOf(entry);
    const relatedRow = related ? records.get(recordKey(related.table, related.id)) : undefined;
    const details: Record<string, unknown> = {};
    if (!isMention) {
      const fieldNames = showableNames(table as never, text(row.fieldNames).split(",").filter(Boolean), loadTableSchema);
      if (fieldNames.length > 0) details.fieldNames = fieldNames;
      if (entry.change === "status-changed") {
        const status = entry.itemKind === "commitment-change" ? text(row.toValue) : text(row.newValue);
        if (status !== "") details.newStatus = status;
      }
      if (entry.change === "due-date-changed") details.newDueDate = text(row.toValue);
      const person = entry.change === "owner-changed" && entry.itemKind === "commitment-change" ? text(row.toValue) : text(row.person);
      if (person !== "") details.person = refOf(person);
      if (typeof row.ownerRole === "string") details.ownerRole = row.ownerRole;
      if (related && relatedRow) {
        const typeName = related.table === "interaction" && types.value ? typeRefOf(types.value, text(relatedRow.interactionType)).name : null;
        details.related = { kind: related.table, id: related.id, name: nameOf(related.table, relatedRow), path: PATH_OF[related.table](related.id), ...(related.table === "interaction" ? { typeName } : {}) };
      }
    }

    const itemActor = isMention ? (isSent ? ctx.me : text(row.author)) : actorId === "" ? null : actorId;
    const mayOpen = (colleague: string) => ctx.mayColleagueOpen(colleague, table, record);
    const itemMarks = marks.value.filter((mark) => (entry.sentRows ?? [row]).some((candidate) => candidate.id === mark.itemId) || mark.itemId === entry.id);
    const noted = notedViewOf({ me: ctx.me, itemActor, marks: itemMarks, mayStillOpen: mayOpen, refOf });
    const mention: FeedItem["mention"] = !isMention ? null
      : isSent ? { recipients: mentionRecipientsOf({ reached: (entry.sentRows ?? []).map((sent) => text(sent.recipient)), marks: itemMarks, mayStillOpen: mayOpen, refOf }) }
        : { author: { id: text(row.author), displayName: text(row.authorName) || refOf(text(row.author)).displayName } };

    return {
      itemKind: entry.itemKind, id: entry.id, occurredOn: entry.occurredOn, actor, change: isMention ? null : (entry.change ?? null), details,
      record: { kind: table, id: entry.record.id, name: nameOf(table, record), path: PATH_OF[table](entry.record.id) },
      sensitivity: levels.get(entry)!, trust: buildTrustFacts(record, ctx.whoCanSee), reasons: entry.reasons,
      follow: FOLLOWABLE.includes(table) ? { offered: true, following: ctx.followed.has(recordKey(table, entry.record.id)) } : null,
      // The caller's own change or own mention cannot be noted (FR-019). A system entry has no author, so anyone may note it.
      mayNote: !(actorId === ctx.me || isSent), myMark: noted.myMark, notedBy: isMention && !isSent ? null : noted.notedBy, mention,
    };
  });
  return { ok: true, value: items };
}
