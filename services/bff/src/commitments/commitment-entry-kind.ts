// F-021 T071 (FR-026, FS-INT-04; F-016 contracts/timeline-building-block.md TB-01): the `commitment` kind of the timeline building
// block. It adds the commitments linked to a timeline's people, read only through F-006 as the signed-in user, so a commitment,
// link or person the user may not open is never returned or counted.
// - Under "overdue" and "upcoming": the open commitments (Open, In progress), oldest due first; overdue is the shared rule's.
// - Under "history": the Done commitments, newest closed first. Cancelled and removed commitments are not entries.
// The kind supports the keyword filter only; any other filter the user chooses leaves commitments out (the block's rule, FR-003).
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { canberraDateOf, dueState } from "../../../../packages/commitment-rules";
import type { ReadOptions } from "../access/access-reads";
import { entryPeopleOf } from "../interactions/entry-people";
import { TimelineReadFailure, type KindPage, type TimelineEntry, type TimelineEntryKind, type TimelineGroup, type TimelineKindCall } from "../timeline/entry-kinds";
import { compareSortKeys, sortKeyOf } from "../timeline/timeline-merge";
import { dueFactsOf, isRemovedRow, statusOf } from "./commitment-page";

const COMMITMENT_FIELDS = ["title", "status", "dueDate", "closedOn", "removal", "state"];
const LINK_FIELDS = ["person", "artefact"];
const COMMITMENT_IDS_ONLY: ReadOptions = { artefactsAreCommitmentIds: true };

/** The most commitments one timeline considers: the people's links are read in the store's batches. */
const MOST_COMMITMENTS = 1000;

const STATUS_WORDS = { open: "Open", "in-progress": "In progress", done: "Done" } as const;

/** A read that failed fails the whole timeline page, with the failure the door answers with. */
function valueOf<T>(read: { ok: true; value: T } | { ok: false; failure: ConstructorParameters<typeof TimelineReadFailure>[0] }): T {
  if (!read.ok) throw new TimelineReadFailure(read.failure);
  return read.value;
}

/** Where a commitment sits and the date it is sorted by, or undefined when it is not an entry. */
function placeOf(row: StoredRecord, today: string): { group: TimelineGroup; date: string } | undefined {
  if (isRemovedRow(row)) return undefined;
  const status = statusOf(row);
  if (status === "cancelled") return undefined;
  if (status === "done") return typeof row.closedOn === "string" ? { group: "history", date: new Date(row.closedOn).toISOString() } : undefined;
  const group = dueState(dueFactsOf(row), today) === "overdue" ? "overdue" : "upcoming";
  return { group, date: `${String(row.dueDate).slice(0, 10)}T00:00:00.000Z` };
}

async function page(call: TimelineKindCall, after: Parameters<TimelineEntryKind["page"]>[1], limit: number): Promise<KindPage> {
  if (call.subjectPeople.length === 0) return { entries: [], hasMore: false };
  // CR-F021-12: these links give commitment ids and nothing else; the commitments are then read as the user, so F-006 does
  // not read an interaction for each link (F-016's timeline store-call budget).
  const links = valueOf(await call.reader.listIn("link", "person", call.subjectPeople, { fields: LINK_FIELDS }, COMMITMENT_IDS_ONLY));
  const ids = [...new Set(links.map((link) => String(link.artefact)))].slice(0, MOST_COMMITMENTS);
  if (ids.length === 0) return { entries: [], hasMore: false };
  const rows = valueOf(await call.reader.listIn("commitment", "id", ids, { fields: COMMITMENT_FIELDS }));
  const today = canberraDateOf(call.now);
  const keyword = call.filters.q?.toLowerCase();
  const candidates = rows.flatMap((row) => {
    const place = placeOf(row, today);
    if (place === undefined || (keyword !== undefined && !String(row.title ?? "").toLowerCase().includes(keyword))) return [];
    const entry = { ...place, subject: String(row.title ?? ""), id: row.id };
    return [{ row, ...place, key: sortKeyOf(entry) }];
  }).sort((first, second) => compareSortKeys(first.key, second.key))
    .filter((candidate) => after === null || compareSortKeys(candidate.key, after) > 0);
  const shown = candidates.slice(0, limit);
  const people = (await entryPeopleOf(call.reader, shown.map((candidate) => ({ id: candidate.row.id, occurredAt: Date.parse(candidate.date) })), {}, COMMITMENT_IDS_ONLY)).peopleOf;
  const entries = shown.map(({ row, group, date }): TimelineEntry => {
    const status = statusOf(row);
    return {
      kind: "commitment", id: row.id, group, systemEntry: false, date, hasTime: false, subject: String(row.title ?? ""),
      status: status === "done" ? { word: STATUS_WORDS.done, tone: "good" } : { word: STATUS_WORDS[status as "open" | "in-progress"], tone: "steady" },
      people: people.get(row.id) ?? [], summary: null, source: null, path: `/my-commitments/${row.id}`,
    };
  });
  return { entries, hasMore: candidates.length > limit };
}

export const commitmentEntryKind: TimelineEntryKind = {
  id: "commitment",
  recordTypes: ["person", "organisation"],
  supportedFilters: ["q"],
  page,
};
