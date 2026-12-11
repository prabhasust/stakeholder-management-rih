// F-035 T041 (FR-001, FR-002, FR-005, FR-007, FR-008, FR-011; data-model.md section 4): one page of the feed. It works out the
// caller's record set, reads the sources the filter needs, drops every item the caller may not see BEFORE the page is cut (so a
// hidden record leaves no short page and no gap), merges and orders what is left, cuts the page with a keyset and builds its items.
// Everything is read as the signed-in user. The result says whether anything could be missing (`complete`).
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { canberraDateOf } from "../../../../packages/commitment-rules/canberra-date";
import type { RegisterReader } from "../register/register-reads";
import type { ReadResult } from "../register/visible-organisation";
import { cursorKeyOf, keyOfCursor, mergeSources, pageOf, type FeedKey } from "./feed-merge";
import { feedItemsOf, type FeedContext, type FeedItem } from "./feed-items";
import { activityEntries, historyEntries, mentionEntries, overdueEntries, type FeedEntry, type FeedReason } from "./feed-sources";
import { windowStartOf } from "./feed-window";
import { levelOfEntry, readItemRecords, recordKey } from "./item-access";
import { recordSetOf, type RecordRef } from "./record-set";

export type FeedFilter = "all" | "followed" | "owned" | "mentioned";

export interface FeedRequest {
  filter: FeedFilter;
  pageSize: number;
  /** The key to continue after, already checked by the door. */
  after?: FeedKey;
  now: Date;
}

export interface FeedPageResult {
  items: FeedItem[];
  windowStart: string;
  complete: boolean;
  /** The key to continue from, or undefined on the last page. */
  next: FeedKey | undefined;
}

export { cursorKeyOf, keyOfCursor };

const isCommitment = (ref: RecordRef) => ref.table === "commitment";

/** The owned commitments' rows, read as the user, for the overdue source. A commitment that is archived or removed is not overdue. */
async function ownedCommitmentRows(reader: RegisterReader, owned: readonly RecordRef[]): Promise<ReadResult<StoredRecord[]>> {
  const ids = owned.filter(isCommitment).map((ref) => ref.id);
  const rows: StoredRecord[] = [];
  for (let start = 0; start < ids.length; start += 100) {
    const read = await reader.listIn("commitment", "id", ids.slice(start, start + 100), { fields: ["dueDate", "status", "removal", "title"], includeArchived: true });
    if (!read.ok) return read;
    rows.push(...read.value.filter((row) => row.removal !== "soft-deleted" && row.state !== "archived"));
  }
  return { ok: true, value: rows };
}

/** What the door gives; the page adds the followed set it works out itself. */
export type PageContext = Omit<FeedContext, "followed">;

export async function feedPageOf(ctx: PageContext, request: FeedRequest): Promise<ReadResult<FeedPageResult>> {
  const { reader, me } = ctx;
  const windowStart = windowStartOf(request.now);
  const set = await recordSetOf(reader, request.now);
  if (!set.ok) return set;
  const { followed, owned } = set.value;
  const inFollowed = new Set(followed.map((ref) => recordKey(ref.table, ref.id)));
  const inOwned = new Set(owned.map((ref) => recordKey(ref.table, ref.id)));
  const reasonsOf = (ref: RecordRef): FeedReason[] => [...(inFollowed.has(recordKey(ref.table, ref.id)) ? ["followed" as const] : []), ...(inOwned.has(recordKey(ref.table, ref.id)) ? ["owned" as const] : [])];

  const { filter } = request;
  const sourceRecords = filter === "followed" ? followed : filter === "owned" ? owned : [...followed, ...owned.filter((ref) => !inFollowed.has(recordKey(ref.table, ref.id)))];
  const wantsChanges = filter !== "mentioned";
  const wantsOwnedWork = filter === "all" || filter === "owned";
  const sources: FeedEntry[][] = [];
  let complete = set.value.complete;

  if (wantsChanges) {
    const changes = await activityEntries(reader, sourceRecords, windowStart, reasonsOf);
    if (!changes.ok) return changes;
    sources.push(changes.value.entries);
    complete &&= changes.value.complete;
  }
  if (wantsOwnedWork) {
    const history = await historyEntries(reader, owned.filter(isCommitment), windowStart);
    if (!history.ok) return history;
    sources.push(history.value.entries);
    complete &&= history.value.complete;
    const commitments = await ownedCommitmentRows(reader, owned);
    if (!commitments.ok) return commitments;
    sources.push(overdueEntries(commitments.value, canberraDateOf(request.now), windowStart));
  }
  if (filter === "all" || filter === "mentioned") {
    const mentions = await mentionEntries(reader, me, windowStart, { toMe: true, fromMe: filter === "all" });
    if (!mentions.ok) return mentions;
    sources.push(mentions.value.entries);
    complete &&= mentions.value.complete;
  }

  return pageFromSources(ctx, sources, inFollowed, request, windowStart, complete);
}

/**
 * The part both pages share: merge the sources, drop what the caller may not see BEFORE the page is cut, cut it, build its items.
 * Dropping first is what keeps a hidden record from leaving a short page or a gap (FR-008).
 */
async function pageFromSources(
  ctx: PageContext, sources: FeedEntry[][], followed: ReadonlySet<string>,
  request: { pageSize: number; after?: FeedKey }, windowStart: Date, complete: boolean,
): Promise<ReadResult<FeedPageResult>> {
  const merged = mergeSources(sources);
  const records = await readItemRecords(ctx.reader, merged);
  if (!records.ok) return records;
  const visible = merged.filter((entry) => levelOfEntry(entry, records.value) !== undefined);
  const page = pageOf(visible, request.pageSize, request.after);
  const items = await feedItemsOf({ ...ctx, followed }, page.items, records.value);
  if (!items.ok) return items;
  return { ok: true, value: { items: items.value, windowStart: windowStart.toISOString(), complete, next: page.next } };
}

export interface RecordPageRequest {
  record: RecordRef;
  pageSize: number;
  after?: FeedKey;
  now: Date;
}

/**
 * One record's "Activity" tab (FR-006): the changes of the last 30 days on this record, under the feed's window, order and access
 * rules. Unlike the feed it lists a commitment's history and overdue item whoever owns it (anyone who may open the record may
 * read what changed on it), and it never lists mentions. The door has already read the record as the caller.
 */
export async function recordPageOf(ctx: PageContext, request: RecordPageRequest): Promise<ReadResult<FeedPageResult>> {
  const { reader } = ctx;
  const { record } = request;
  const windowStart = windowStartOf(request.now);
  const set = await recordSetOf(reader, request.now);
  if (!set.ok) return set;
  const key = recordKey(record.table, record.id);
  const inFollowed = new Set(set.value.followed.map((ref) => recordKey(ref.table, ref.id)));
  const reasons: FeedReason[] = [
    ...(inFollowed.has(key) ? ["followed" as const] : []),
    ...(set.value.owned.some((ref) => recordKey(ref.table, ref.id) === key) ? ["owned" as const] : []),
  ];

  const changes = await activityEntries(reader, [record], windowStart, () => reasons);
  if (!changes.ok) return changes;
  const sources: FeedEntry[][] = [changes.value.entries];
  let complete = changes.value.complete;
  if (isCommitment(record)) {
    // The history and overdue sources say "owned" because the feed reads them for owned commitments only; here the caller may
    // not own this one, so the reasons are the record's own.
    const withReasons = (entry: FeedEntry): FeedEntry => ({ ...entry, reasons });
    const history = await historyEntries(reader, [record], windowStart);
    if (!history.ok) return history;
    sources.push(history.value.entries.map(withReasons));
    complete &&= history.value.complete;
    const commitments = await ownedCommitmentRows(reader, [record]);
    if (!commitments.ok) return commitments;
    sources.push(overdueEntries(commitments.value, canberraDateOf(request.now), windowStart).map(withReasons));
  }
  return pageFromSources(ctx, sources, inFollowed, request, windowStart, complete);
}
