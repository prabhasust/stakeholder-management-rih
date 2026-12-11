// F-035 T022, T023 (FR-029, FR-031, FR-032): data/synthetic/config/activity-plan.json resolved to concrete rows: the
// activity entries, commitment-history rows, follows, mentions and noted marks the pack adds, who made them, and what
// they are attached to. The item generator writes these rows to the records seed, and the answer key works out what
// each user should see from the same layout and the earlier rows, so neither reads the other and neither reads the hub's
// code. Every value is invented; the same plan, users, names and earlier rows always give the same layout.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { hubRowId } from "./hub-records";
import type { SeededHubUserEntry } from "./seeded-users";
import type { Sensitivity } from "./types";

export const ACTIVITY_PLAN_PATH = "data/synthetic/config/activity-plan.json";

export type RecordTable = "person" | "organisation" | "issue" | "commitment";
export type ChangeKind = "created" | "owner-added" | "owner-removed" | "moved-organisation" | "interaction-confirmed" | "details-updated"
  | "status-changed" | "owner-changed" | "due-date-changed" | "text-updated" | "stakeholder-linked" | "archived";
export type ItemKind = "change" | "commitment-change" | "overdue" | "mention";

interface PlannedChange {
  label: string; case: string; record: string; change: ChangeKind; days: number; at: string; actor: string;
  fieldNames?: string[]; newValue?: string; person?: string; ownerRole?: "primary" | "secondary"; related?: string;
}
interface PlannedHistory { label: string; case: string; record: string; field: "status" | "due-date" | "owner"; from: string | null; to: string; days: number; at: string; by: string }
interface PlannedFollow { case: string; user: string; record: string; since: number; stopped?: number }
interface PlannedMention { case: string; key: string; author: string; recipients: string[]; record: string; days: number; at: string }
interface PlannedMark { case: string; by: string; item: string; days: number; at: string; noted: boolean }
export interface PlannedAttempt { user: string; action: "follow" | "follow-twice" | "stop-following" | "mention" | "mention-twice" | "mark" | "unmark"; target?: string; item?: string; recipients?: string[] }
export interface PlannedCase {
  caseId: string; frItem: string; users: string[]; feeds?: boolean; records?: string[]; following?: boolean; pages?: boolean;
  attempts?: PlannedAttempt[]; notedViews?: Array<{ item: string; viewers: string[] }>;
  neverSeen?: { records?: string[]; fieldNames?: boolean; canaries?: string[]; textsOf?: string[] };
}
export interface ActivityPlan {
  namedCanary: string;
  users: Record<string, string>;
  leavers: string[];
  movers: string[];
  records: Record<string, [RecordTable, string]>;
  interactions: Record<string, string>;
  captureItems: string[];
  newInteraction: { alias: string; subject: string; type: string; daysBeforeT: number; at: string; responsible: string; scope: string; sensitivity: Sensitivity };
  changes: PlannedChange[];
  history: PlannedHistory[];
  follows: PlannedFollow[];
  mentions: PlannedMention[];
  marks: PlannedMark[];
  volume: { case: string; user: string; actors: string[]; perRecord: number; records: Array<[RecordTable, string]> };
  cases: PlannedCase[];
}

export const loadActivityPlan = (): ActivityPlan => JSON.parse(readFileSync(ACTIVITY_PLAN_PATH, "utf8")) as ActivityPlan;

/** A row of the records seed as the layout and the key read it: its placement and its form. */
export interface SeedRow { itemId: string; scope: string; sensitivity: Sensitivity; mockSeedForm: Record<string, unknown> }

/** What the layout knows of a record, read from the earlier rows. */
export interface RecordFacts {
  table: RecordTable; id: string; name: string; scope: string; sensitivity: Sensitivity;
  /** A soft-deleted record gives no item (FR-009). */
  removed: boolean;
}
export interface InteractionFacts { id: string; subject: string; typeName: string; scope: string; sensitivity: Sensitivity; confirmed: boolean; removed: boolean }

export interface LaidActivity {
  label: string; caseId: string; number: number; id: string; recordTable: RecordTable; recordId: string; change: ChangeKind; occurredOn: string; daysBeforeT: number;
  actorId: string | null; actorName: string | null; fieldNames: string | null; newValue: string | null; personId: string | null;
  ownerRole: "primary" | "secondary" | null; relatedTable: "organisation" | "interaction" | "person" | null; relatedId: string | null; scope: string; sensitivity: Sensitivity;
  /** Position in the plan: the order the rows were saved, which breaks a tie of equal times. */
  savedOrder: number;
}
export interface LaidHistory {
  label: string; caseId: string; number: number; id: string; commitmentId: string; field: "status" | "due-date" | "owner"; fromValue: string | null; toValue: string;
  byId: string; on: string; daysBeforeT: number; scope: string; sensitivity: Sensitivity;
}
export interface LaidFollow {
  caseId: string; number: number; id: string; followerId: string; recordTable: RecordTable; recordId: string; following: boolean; since: string; stoppedOn: string | null;
  sinceDaysBeforeT: number; scope: string; sensitivity: Sensitivity;
}
export interface LaidMention {
  label: string; caseId: string; number: number; id: string; mentionKey: string; sendKey: string; authorId: string; authorName: string; recipientId: string;
  recordTable: RecordTable; recordId: string; sentOn: string; daysBeforeT: number; scope: string; sensitivity: Sensitivity;
}
export interface LaidMark {
  caseId: string; number: number; id: string; notedById: string; itemAuthorId: string | null; itemKind: ItemKind; itemId: string; recordTable: RecordTable; recordId: string;
  noted: boolean; notedOn: string; daysBeforeT: number; scope: string; sensitivity: Sensitivity;
}
export interface LaidInteraction {
  alias: string; number: number; id: string; subject: string; type: string; occurredAt: string; daysBeforeT: number; responsibleId: string; scope: string; sensitivity: Sensitivity;
}

export interface ActivityLayout {
  plan: ActivityPlan;
  userIds: Record<string, string>;
  names: ReadonlyMap<string, string>;
  records: Record<string, RecordFacts>;
  interactions: Record<string, InteractionFacts>;
  activities: LaidActivity[];
  history: LaidHistory[];
  follows: LaidFollow[];
  mentions: LaidMention[];
  marks: LaidMark[];
  newInteraction: LaidInteraction;
  /** The ids of the 16 records the volume user follows, in plan order. */
  volumeRecordIds: string[];
}

// ---------------------------------------------------------------------------------------------
// Numbers and fixed values

/** F-035's rows are numbered from 9001 (activity, follow, mention, mark) and 8101 (commitment history, after F-021's 8001 to 8007). */
const FIRST_ROW = 9001;
const FIRST_HISTORY = 8101;
/** The new interaction: F-025 numbers its interactions 9501 up, F-021 its links 9501 to 9599, so 9801 is free. */
const NEW_INTERACTION_NUMBER = 9801;

/**
 * The key's own copy of the id rule of data-model.md section 1 (a version 5 uuid under the F-035 namespace, the parts
 * joined by `:`). Seeded rows carry the ids the doors would choose, so a follow, mention or mark sent again meets the row
 * the pack holds. A test compares these with the doors' own (tests/integration/activity-pack.test.ts).
 */
const ACTIVITY_NAMESPACE = "5b0e7c3a-91d4-4f62-a8c1-2e6d9f40b7a5";

export function uuidV5(namespace: string, name: string): string {
  const bytes = createHash("sha1").update(Buffer.concat([Buffer.from(namespace.replace(/-/g, ""), "hex"), Buffer.from(name, "utf8")])).digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
const idOf = (...parts: ReadonlyArray<string | null | undefined>) => uuidV5(ACTIVITY_NAMESPACE, parts.map((part) => part ?? "").join(":"));

export const followRowId = (follower: string, table: string, record: string) => idOf("follow", follower, table, record);
export const mentionRowId = (author: string, recipient: string, table: string, record: string, canberraDay: string) => idOf("mention", author, recipient, table, record, canberraDay);
export const mentionKeyOf = (author: string, sendKey: string) => idOf("mention-key", author, sendKey);
export const notedMarkRowId = (notedBy: string, itemKind: string, itemId: string) => idOf("noted", notedBy, itemKind, itemId);
export const overdueItemId = (commitment: string, dueDate: string) => idOf("overdue", commitment, dueDate);
export const activityRowId = (record: string, change: string, revision: string, related: string | null, person: string | null) => idOf("activity", record, change, revision, related, person);

/** The Canberra calendar date of an instant, `YYYY-MM-DD`. */
export const canberraDayOf = (iso: string): string => new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Canberra" }).format(new Date(iso));

/** T minus `days` whole days, at `at` (`HH:MM`, UTC). */
export function momentOf(days: number, at: string): string {
  const [hour, minute] = at.split(":").map(Number);
  return new Date(Date.UTC(2026, 11, 1 - days, hour, minute)).toISOString();
}

const entitySetOf = (row: SeedRow) => String(row.mockSeedForm["@srih.entitySet"] ?? "");
const ID_COLUMN: Record<RecordTable, [string, string, string]> = {
  person: ["contacts", "contactid", "fullname"], organisation: ["accounts", "accountid", "name"],
  issue: ["srih_issues", "srih_issueid", "srih_title"], commitment: ["srih_commitments", "srih_commitmentid", "srih_title"],
};
const TYPE_WORDS: Record<string, string> = { meeting: "meeting", call: "call", email: "email", note: "note" };

/** The records the plan names, read from the earlier rows. The layout stops if one is missing: a case never lies. */
function recordFactsOf(plan: ActivityPlan, rows: readonly SeedRow[]): Record<string, RecordFacts> {
  const facts: Record<string, RecordFacts> = {};
  const read = (alias: string, table: RecordTable, id: string): RecordFacts => {
    const [entitySet, idColumn, nameColumn] = ID_COLUMN[table];
    const row = rows.find((candidate) => entitySetOf(candidate) === entitySet && String(candidate.mockSeedForm[idColumn]) === id);
    if (!row) throw new Error(`activity-plan-unknown-record ${alias} ${id}`);
    const form = row.mockSeedForm;
    return { table, id, name: String(form[nameColumn]), scope: row.scope, sensitivity: row.sensitivity, removed: form.srih_removal === "soft-deleted" };
  };
  for (const [alias, [table, id]] of Object.entries(plan.records)) facts[alias] = read(alias, table, id);
  plan.volume.records.forEach(([table, id], index) => { facts[`volume${index + 1}`] = read(`volume${index + 1}`, table, id); });
  return facts;
}

function interactionFactsOf(plan: ActivityPlan, rows: readonly SeedRow[]): Record<string, InteractionFacts> {
  const facts: Record<string, InteractionFacts> = {};
  for (const [alias, id] of Object.entries(plan.interactions)) {
    const row = rows.find((candidate) => entitySetOf(candidate) === "srih_interactions" && String(candidate.mockSeedForm.srih_interactionid) === id);
    if (!row) throw new Error(`activity-plan-unknown-interaction ${alias} ${id}`);
    const form = row.mockSeedForm;
    facts[alias] = {
      id, subject: String(form.srih_subject), typeName: TYPE_WORDS[String(form.srih_interactiontype)] ?? String(form.srih_interactiontype), scope: row.scope, sensitivity: row.sensitivity,
      confirmed: form.srih_status === "confirmed", removed: form.srih_removal !== undefined && form.statecode === 1,
    };
  }
  const planned = plan.newInteraction;
  facts[planned.alias] = {
    id: hubRowId("interaction", NEW_INTERACTION_NUMBER), subject: planned.subject, typeName: TYPE_WORDS[planned.type] ?? planned.type,
    scope: planned.scope, sensitivity: planned.sensitivity, confirmed: true, removed: false,
  };
  return facts;
}

/**
 * The plan resolved against the earlier rows (the records seed without F-035's own). `names` maps a hub user to the name the
 * directory gives them; it is the name the entries keep (`actorName`) and the name a sentence shows.
 */
export function layoutActivity(users: readonly SeededHubUserEntry[], earlierRows: readonly SeedRow[], names: ReadonlyMap<string, string>, plan: ActivityPlan = loadActivityPlan()): ActivityLayout {
  const known = new Set(users.map((user) => user.hubUserId));
  for (const [alias, id] of Object.entries(plan.users)) if (!known.has(id)) throw new Error(`activity-plan-unknown-user ${alias}`);
  const userIds = plan.users;
  const idOfUser = (alias: string): string => userIds[alias] ?? (() => { throw new Error(`activity-plan-unknown-user ${alias}`); })();
  const nameOfUser = (alias: string): string => names.get(idOfUser(alias)) ?? (() => { throw new Error(`activity-plan-no-name ${alias}`); })();

  const records = recordFactsOf(plan, earlierRows);
  const interactions = interactionFactsOf(plan, earlierRows);
  const recordOf = (alias: string): RecordFacts => records[alias] ?? (() => { throw new Error(`activity-plan-unknown-record ${alias}`); })();
  const relatedOf = (alias: string): { table: "organisation" | "interaction" | "person"; id: string } => {
    if (interactions[alias]) return { table: "interaction", id: interactions[alias].id };
    const found = recordOf(alias);
    if (found.table !== "organisation" && found.table !== "person") throw new Error(`activity-plan-bad-related ${alias}`);
    return { table: found.table, id: found.id };
  };

  // The volume user's feed: three entries on each of 16 followed records, each at its own minute so no two share a time.
  const volumeChanges: PlannedChange[] = plan.volume.records.flatMap((_record, index) => Array.from({ length: plan.volume.perRecord }, (_, part): PlannedChange => ({
    label: `V${String(index + 1).padStart(2, "0")}${part + 1}`, case: plan.volume.case, record: `volume${index + 1}`,
    change: part === 0 ? "created" : "details-updated", days: 1 + ((index * 5 + part * 9) % 27), at: `${String(6 + part).padStart(2, "0")}:${String(index * 3 + part).padStart(2, "0")}`,
    actor: plan.volume.actors[(index + part) % plan.volume.actors.length], ...(part === 0 ? {} : { fieldNames: [part === 1 ? "positionTitle" : "workPhone"] }),
  })));

  const activities = [...plan.changes, ...volumeChanges].map((planned, index): LaidActivity => {
    const record = recordOf(planned.record);
    const related = planned.related ? relatedOf(planned.related) : null;
    const personId = planned.person ? idOfUser(planned.person) : null;
    const isSystem = planned.actor === "system";
    return {
      label: planned.label, caseId: planned.case, number: FIRST_ROW + index,
      id: activityRowId(record.id, planned.change, `pack-${index + 1}`, related?.id ?? null, personId),
      recordTable: record.table, recordId: record.id, change: planned.change, occurredOn: momentOf(planned.days, planned.at), daysBeforeT: planned.days,
      actorId: isSystem ? null : idOfUser(planned.actor), actorName: isSystem ? null : nameOfUser(planned.actor),
      fieldNames: planned.fieldNames ? planned.fieldNames.join(",") : null, newValue: planned.newValue ?? null, personId,
      ownerRole: planned.ownerRole ?? null, relatedTable: related?.table ?? null, relatedId: related?.id ?? null,
      scope: record.scope, sensitivity: record.sensitivity, savedOrder: index,
    };
  });

  const history = plan.history.map((planned, index): LaidHistory => {
    const record = recordOf(planned.record);
    const asValue = (word: string | null) => (word === null ? null : planned.field === "owner" ? idOfUser(word) : word);
    return {
      label: planned.label, caseId: planned.case, number: FIRST_HISTORY + index, id: hubRowId("commitment-history", FIRST_HISTORY + index), commitmentId: record.id,
      field: planned.field, fromValue: asValue(planned.from), toValue: asValue(planned.to) as string, byId: idOfUser(planned.by),
      on: momentOf(planned.days, planned.at), daysBeforeT: planned.days, scope: record.scope, sensitivity: record.sensitivity,
    };
  });

  // Follows: the plan's own, then one for the volume user on each of the 16 records.
  const plannedFollows: PlannedFollow[] = [
    ...plan.follows,
    ...plan.volume.records.map((_, index): PlannedFollow => ({ case: plan.volume.case, user: plan.volume.user, record: `volume${index + 1}`, since: 29 })),
  ];
  const follows = plannedFollows.map((planned, index): LaidFollow => {
    const record = recordOf(planned.record);
    const followerId = idOfUser(planned.user);
    return {
      caseId: planned.case, number: FIRST_ROW + index, id: followRowId(followerId, record.table, record.id), followerId, recordTable: record.table, recordId: record.id,
      following: planned.stopped === undefined, since: momentOf(planned.since, "00:30"), stoppedOn: planned.stopped === undefined ? null : momentOf(planned.stopped, "00:30"),
      sinceDaysBeforeT: planned.since, scope: record.scope, sensitivity: record.sensitivity,
    };
  });

  // Mentions: one row for each colleague a send reached (R-15). Rows of one send share the key.
  let mentionNumber = FIRST_ROW;
  const mentions = plan.mentions.flatMap((planned) => planned.recipients.map((recipient): LaidMention => {
    const record = recordOf(planned.record);
    const authorId = idOfUser(planned.author);
    const sentOn = momentOf(planned.days, planned.at);
    const recipientId = idOfUser(recipient);
    return {
      label: `mention:${planned.key}`, caseId: planned.case, number: mentionNumber++, id: mentionRowId(authorId, recipientId, record.table, record.id, canberraDayOf(sentOn)),
      mentionKey: mentionKeyOf(authorId, planned.key), sendKey: planned.key, authorId, authorName: nameOfUser(planned.author), recipientId,
      recordTable: record.table, recordId: record.id, sentOn, daysBeforeT: planned.days, scope: record.scope, sensitivity: record.sensitivity,
    };
  }));

  const marks = plan.marks.map((planned, index): LaidMark => {
    const notedById = idOfUser(planned.by);
    const notedOn = momentOf(planned.days, planned.at);
    const common = { caseId: planned.case, number: FIRST_ROW + index, notedById, noted: planned.noted, notedOn, daysBeforeT: planned.days };
    if (planned.item.startsWith("overdue:")) {
      const record = recordOf(planned.item.slice("overdue:".length));
      const due = String(earlierRows.find((row) => entitySetOf(row) === "srih_commitments" && row.mockSeedForm.srih_commitmentid === record.id)?.mockSeedForm.srih_duedate);
      const itemId = overdueItemId(record.id, due);
      return { ...common, id: notedMarkRowId(notedById, "overdue", itemId), itemAuthorId: null, itemKind: "overdue", itemId, recordTable: record.table, recordId: record.id, scope: record.scope, sensitivity: record.sensitivity };
    }
    if (planned.item.startsWith("mention:")) {
      const row = mentions.find((candidate) => candidate.label === planned.item && candidate.recipientId === notedById);
      if (!row) throw new Error(`activity-plan-mark-on-unknown-mention ${planned.item}`);
      return { ...common, id: notedMarkRowId(notedById, "mention", row.id), itemAuthorId: row.authorId, itemKind: "mention", itemId: row.id, recordTable: row.recordTable, recordId: row.recordId, scope: row.scope, sensitivity: row.sensitivity };
    }
    const change = activities.find((candidate) => candidate.label === planned.item);
    if (!change) throw new Error(`activity-plan-mark-on-unknown-item ${planned.item}`);
    return { ...common, id: notedMarkRowId(notedById, "change", change.id), itemAuthorId: change.actorId, itemKind: "change", itemId: change.id, recordTable: change.recordTable, recordId: change.recordId, scope: change.scope, sensitivity: change.sensitivity };
  });

  const planned = plan.newInteraction;
  const newInteraction: LaidInteraction = {
    alias: planned.alias, number: NEW_INTERACTION_NUMBER, id: hubRowId("interaction", NEW_INTERACTION_NUMBER), subject: planned.subject, type: planned.type,
    occurredAt: momentOf(planned.daysBeforeT, planned.at), daysBeforeT: planned.daysBeforeT, responsibleId: idOfUser(planned.responsible), scope: planned.scope, sensitivity: planned.sensitivity,
  };

  return { plan, userIds, names, records, interactions, activities, history, follows, mentions, marks, newInteraction, volumeRecordIds: plan.volume.records.map(([, id]) => id) };
}
