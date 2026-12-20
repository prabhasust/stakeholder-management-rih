// F-035 T023 (FR-029, FR-031, FR-032): the activity rows for the records seed (SYS-006): the entries, the commitment-history
// rows, the follows, the mentions, the noted marks and the one new interaction whose subject carries the feed canary.
// Every value is invented; the same plan, users and earlier rows always give the same items. A row takes the scope and
// sensitivity of its record (the store's `child-of` rule), and a date is an offset from T.
import { readFileSync } from "node:fs";
import { makeHubRecordItem, recordOwnerFor, type Placement, type RecordPerson } from "./hub-records";
import {
  layoutActivity, type ActivityLayout, type LaidActivity, type LaidFollow, type LaidHistory, type LaidInteraction, type LaidMark, type LaidMention, type SeedRow,
} from "./activity-layout";
import type { SeededHubUserEntry } from "./seeded-users";
import type { PackItem } from "./types";

/** A column with no value is left out of the row, not stored as null (as the other record items do). */
const present = (columns: Record<string, unknown>): Record<string, unknown> => Object.fromEntries(Object.entries(columns).filter(([, value]) => value !== null && value !== undefined));

/**
 * Where an item sits. The item's responsible person is the accountable owner of its scope, as for every record the pack
 * adds, never the user a row names: a row may name a leaver or a mover, and F-009's change records read who owns records.
 */
const placementOf = (people: readonly RecordPerson[]) =>
  (one: { scope: string; sensitivity: PackItem["sensitivity"]; daysBeforeT: number }): Placement =>
    ({ scope: one.scope, sensitivity: one.sensitivity, responsiblePersonId: recordOwnerFor(one.scope, people).hubUserId, dateOffset: -one.daysBeforeT });

/** Every activity item, in a fixed order: the interaction, then the entries, history, follows, mentions and marks. */
export function activityItemsOf(layout: ActivityLayout, people: readonly RecordPerson[]): PackItem[] {
  const placed = placementOf(people);

  const activityItem = (one: LaidActivity): PackItem => makeHubRecordItem("activity", one.number, present({
    srih_activityid: one.id, srih_recordtable: one.recordTable, srih_record: one.recordId, srih_change: one.change, srih_occurredon: one.occurredOn,
    srih_actor: one.actorId, srih_actorname: one.actorName, srih_fieldnames: one.fieldNames, srih_newvalue: one.newValue, srih_person: one.personId,
    srih_ownerrole: one.ownerRole, srih_relatedtable: one.relatedTable, srih_related: one.relatedId,
  }), placed(one), "general-personal");

  const historyItem = (one: LaidHistory): PackItem => makeHubRecordItem("commitment-history", one.number, present({
    _srih_commitment_value: one.commitmentId, srih_field: one.field, srih_fromvalue: one.fromValue, srih_tovalue: one.toValue, _srih_actedby_value: one.byId, srih_actedon: one.on,
  }), placed(one), "sensitive");

  const followItem = (one: LaidFollow): PackItem => makeHubRecordItem("follow", one.number, present({
    srih_followid: one.id, srih_follower: one.followerId, srih_recordtable: one.recordTable, srih_record: one.recordId, srih_following: one.following,
    srih_since: one.since, srih_stoppedon: one.stoppedOn,
  }), placed({ ...one, daysBeforeT: one.sinceDaysBeforeT }), "general-personal");

  const mentionItem = (one: LaidMention): PackItem => makeHubRecordItem("mention", one.number, present({
    srih_mentionid: one.id, srih_mentionkey: one.mentionKey, srih_author: one.authorId, srih_authorname: one.authorName, srih_recipient: one.recipientId,
    srih_recordtable: one.recordTable, srih_record: one.recordId, srih_senton: one.sentOn,
  }), placed(one), "general-personal");

  const markItem = (one: LaidMark): PackItem => makeHubRecordItem("noted-mark", one.number, present({
    srih_notedmarkid: one.id, srih_notedby: one.notedById, srih_itemauthor: one.itemAuthorId, srih_itemkind: one.itemKind, srih_itemid: one.itemId,
    srih_recordtable: one.recordTable, srih_record: one.recordId, srih_noted: one.noted, srih_notedon: one.notedOn,
  }), placed(one), "general-personal");

  /** The one new interaction: a retail-facing, sensitive meeting whose subject holds the feed canary (FR-029 item 8). It carries no link. */
  const interactionItem = (one: LaidInteraction): PackItem => makeHubRecordItem("interaction", one.number, {
    srih_subject: one.subject, srih_interactiontype: one.type, srih_occurredat: one.occurredAt, srih_sourcetype: "synthetic", srih_status: "confirmed",
    srih_summary: "Synthetic discussion held for the activity feed's ring-fence case.", _srih_responsibleperson_value: one.responsibleId,
  }, placed(one), "sensitive");

  return [
    interactionItem(layout.newInteraction), ...layout.activities.map(activityItem), ...layout.history.map(historyItem),
    ...layout.follows.map(followItem), ...layout.mentions.map(mentionItem), ...layout.marks.map(markItem),
  ];
}

const generatedUsers = (): SeededHubUserEntry[] =>
  (JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] }).seededHubUsers;

/**
 * F-035's rows: the entries, follows, mentions and marks (their own tables), the history rows from 8101 (F-021's are 8001
 * to 8007) and the interaction 9801 (F-025's are 9501 and up).
 */
export const isActivityRow = (row: Pick<SeedRow, "itemId">): boolean => /^PACK-(ACT|FOL|MEN|NTD)-\d+$/.test(row.itemId)
  || /^PACK-CHI-81\d{2}$/.test(row.itemId) || row.itemId === "PACK-INT-9801";

/** The rows of the generated records seed that are not F-035's, for a caller (a test) that has not just derived them. */
export function generatedEarlierRows(): SeedRow[] {
  const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: SeedRow[] };
  return seed.records.filter((record) => !record.itemId.startsWith("FAULT-") && !isActivityRow(record));
}

/** The names the directory gives each hub user, from the generated identity seed, for a caller (a test) that has not just built the directory. */
export function generatedUserNames(): Map<string, string> {
  const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-001.json", "utf8")) as { records: Array<{ mockSeedForm: { id?: string; displayName?: string } }> };
  return new Map(seed.records.flatMap((record) => (record.mockSeedForm.id && record.mockSeedForm.displayName ? [[record.mockSeedForm.id, record.mockSeedForm.displayName] as [string, string]] : [])));
}

/** Every activity item. The generator passes the seeded users, names and rows it has just derived; a test may pass none. */
export function createActivityItems(users: readonly SeededHubUserEntry[] = generatedUsers(), earlierRows: readonly SeedRow[] = generatedEarlierRows(),
  names: ReadonlyMap<string, string> = generatedUserNames()): PackItem[] {
  return activityItemsOf(layoutActivity(users, earlierRows, names), users);
}
