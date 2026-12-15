// F-035 T022 (FR-030; SYN-KEY-01, SYN-KEY-04, SYN-KEY-06): the activity answer key. For each FR-029 case and each seeded user
// who tests it: the feed under each filter, a record's activity, the follow list, the outcome of each follow, mention and
// mark, what the author and a noter of an item see, and what must never appear. Worked out from the plan
// (activity-layout.ts) and the earlier rows, under the key's own reading of F-006's rule (access-answer-key.ts) and of
// data-model.md sections 2 to 4, never from the hub's code, so a defect in the hub cannot hide itself.
// Written before the items. Test-only: never loaded by the hub or a mock (FR-030).
import { readFileSync } from "node:fs";
import { userSeesRecord } from "./access-answer-key";
import type { ActivityLayout, ChangeKind, ItemKind, PlannedAttempt, PlannedCase, RecordTable, SeedRow } from "./activity-layout";
import { canberraDayOf, overdueItemId } from "./activity-layout";
import type { SeededHubUserEntry } from "./seeded-users";
import type { Sensitivity } from "./types";

type Filter = "all" | "followed" | "owned" | "mentioned";
const FILTERS: readonly Filter[] = ["all", "followed", "owned", "mentioned"];

export interface ExpectedItem { itemKind: ItemKind; id: string; words: string; badge: Sensitivity; link: string; systemEntry?: boolean }
interface Refusal { status: 400 | 403 | 404 | 409; type: string; field?: string }
interface Attempt {
  action: PlannedAttempt["action"]; target: string; outcome: "done" | "refused"; refusal?: Refusal; sent?: string[]; notSent?: string[]; rowsAfter?: number;
}
interface NotedView { itemId: string; viewer: string; sees: "noted-by-list" | "own-mark-only" | "nothing"; notedBy?: string[] }
interface Expected {
  feeds?: Record<Filter, ExpectedItem[]>;
  pages?: number;
  complete?: boolean;
  recordActivity?: Array<{ record: string; items: ExpectedItem[]; notFound?: boolean }>;
  following?: string[];
  attempts?: Attempt[];
  notedViews?: NotedView[];
  neverSeen?: { records?: string[]; fieldNames?: string[]; canaries?: string[]; texts?: string[] };
}
interface Entry { caseId: string; seededUser: string; backend: "SYS-006"; connectorTest: string; notInMocks: true; expected: Expected }

export interface ActivityAnswerKey {
  packVersion: string;
  calendarAnchorT: string;
  windowDays: 30;
  counts: { activity: number; follow: number; mention: number; notedMark: number; commitmentHistory: number; interaction: number };
  entries: Entry[];
}

export interface ActivityAnswerKeyInputs {
  packVersion: string;
  layout: ActivityLayout;
  users: readonly SeededHubUserEntry[];
  /** The records seed's rows without any of F-035's. */
  earlierRows: readonly SeedRow[];
}

const TODAY = "2026-12-01";
const DAY = 86_400_000;
const NOT_FOUND = "urn:srih:problem:not_found";
const BAD_REQUEST = "urn:srih:problem:bad_request";
const LEVELS: readonly Sensitivity[] = ["general", "sensitive", "restricted"];
const higherOf = (first: Sensitivity, second: Sensitivity): Sensitivity => (LEVELS.indexOf(first) >= LEVELS.indexOf(second) ? first : second);
const ENTITY_SET: Record<RecordTable, string> = { person: "contacts", organisation: "accounts", issue: "srih_issues", commitment: "srih_commitments" };
const PATH_OF: Record<RecordTable, (id: string) => string> = {
  person: (id) => `/stakeholders/people/${id}`, organisation: (id) => `/stakeholders/organisations/${id}`, issue: (id) => `/issues/${id}`, commitment: (id) => `/my-commitments/${id}`,
};
const FOLLOWABLE: readonly RecordTable[] = ["person", "organisation", "issue"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const COMMITMENT_STATUS_WORDS: Record<string, string> = { "open": "Open", "in-progress": "In progress", "done": "Done", "cancelled": "Cancelled" };
/** The key's own table of field words (UI-04): a field name not here is not named in a sentence. */
const FIELD_WORDS: Record<string, string> = {
  givenName: "given name", familyName: "family name", organisation: "organisation", positionTitle: "position title", branch: "branch", workEmail: "work email",
  workPhone: "work phone", personStatus: "status", nextReviewDate: "next review date", source: "source", name: "name", group: "group",
  parentOrganisation: "parent organisation", organisationType: "organisation type", status: "status", earlierName: "earlier name", stateOfPlay: "state of play", description: "description",
};
const TEXT_COLUMNS = ["srih_stateofplay", "srih_description", "srih_summary", "srih_notes", "srih_decisions", "srih_outcomes", "srih_closurenote"];

const entitySetOf = (row: SeedRow) => String(row.mockSeedForm["@srih.entitySet"] ?? "");
const dateWords = (isoDate: string): string => { const [year, month, day] = isoDate.slice(0, 10).split("-").map(Number); return `${day} ${MONTHS[month - 1]} ${year}`; };
const joinWords = (words: readonly string[]): string => (words.length <= 1 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`);
const fieldWords = (names: string | null): string[] => [...new Set((names ?? "").split(",").flatMap((name) => (Object.hasOwn(FIELD_WORDS, name) ? [FIELD_WORDS[name]] : [])))];

/** The first instant of a Canberra calendar date: 00:00 is 11 or 10 hours ahead of UTC, whichever gives that date. */
function canberraMidnight(day: string): number {
  const utcMidnight = Date.parse(`${day}T00:00:00Z`);
  const found = [11, 10].map((hours) => utcMidnight - hours * 3_600_000).find((instant) => canberraDayOf(new Date(instant).toISOString()) === day && canberraDayOf(new Date(instant - 1).toISOString()) !== day);
  if (found === undefined) throw new Error(`activity-key-no-canberra-midnight ${day}`);
  return found;
}
const dayBefore = (day: string, days: number): string => new Date(Date.parse(`${day}T00:00:00Z`) - days * DAY).toISOString().slice(0, 10);
const WINDOW_START = canberraMidnight(dayBefore(TODAY, 30));

/** Opinion field names of the canonical schemas: no sentence and no reply may hold one (FR-010). */
function opinionFieldNames(): string[] {
  const names = ["assessment", "interaction", "capture-item"].flatMap((table) => {
    const schema = JSON.parse(readFileSync(`packages/canonical-model/schemas/${table}.schema.json`, "utf8")) as { properties: Record<string, { "x-data-class"?: string }> };
    return Object.entries(schema.properties).filter(([, property]) => property["x-data-class"] === "opinion").map(([name]) => name);
  });
  return [...new Set(names)].sort();
}

interface Facts { table: RecordTable; id: string; name: string; scope: string; sensitivity: Sensitivity; removed: boolean }
interface CommitmentFacts extends Facts { status: string; dueDate: string; ownerId: string; active: boolean }
interface Source {
  itemKind: ItemKind; id: string; occurredMs: number; savedOrder: number; record: Facts; change: ChangeKind | "overdue" | null; actorId: string | null;
  fieldNames: string | null; newValue: string | null; personId: string | null; ownerRole: "primary" | "secondary" | null; related: { table: "organisation" | "interaction" | "person"; id: string } | null;
  /** A mention: the colleagues of one send, for its author's item, or the author, for a recipient's item. */
  mention?: { authorId: string; recipientIds: string[] };
}

export function createActivityAnswerKey(inputs: ActivityAnswerKeyInputs): ActivityAnswerKey {
  const { layout, earlierRows } = inputs;
  const { plan } = layout;
  const users = new Map(inputs.users.map((user) => [user.hubUserId, user]));
  const nameOf = (hubUserId: string): string => layout.names.get(hubUserId) ?? (() => { throw new Error(`activity-key-no-name ${hubUserId}`); })();

  // ---------------------------------------------------------------------------------------------
  // The world: every person, organisation, issue and commitment of the earlier rows, and the interactions

  const facts = new Map<string, Facts>();
  const commitments = new Map<string, CommitmentFacts>();
  const issueOwners = new Map<string, string>();
  for (const row of earlierRows) {
    const set = entitySetOf(row);
    const table = (Object.keys(ENTITY_SET) as RecordTable[]).find((candidate) => ENTITY_SET[candidate] === set);
    if (!table) continue;
    const form = row.mockSeedForm;
    const idColumn = { person: "contactid", organisation: "accountid", issue: "srih_issueid", commitment: "srih_commitmentid" }[table];
    const nameColumn = { person: "fullname", organisation: "name", issue: "srih_title", commitment: "srih_title" }[table];
    const one: Facts = { table, id: String(form[idColumn]), name: String(form[nameColumn]), scope: row.scope, sensitivity: row.sensitivity, removed: form.srih_removal === "soft-deleted" };
    facts.set(one.id, one);
    if (table === "issue") issueOwners.set(one.id, String(form._srih_responsibleperson_value));
    if (table === "commitment") {
      commitments.set(one.id, { ...one, status: String(form.srih_status), dueDate: String(form.srih_duedate), ownerId: String(form._srih_responsibleperson_value), active: form.statecode === 0 && form.srih_removal === undefined });
    }
  }
  const interactionFacts = new Map(Object.values(layout.interactions).map((one) => [one.id, one]));

  const mayOpen = (viewerId: string, one: { table: RecordTable | "interaction"; scope: string; sensitivity: Sensitivity; removed: boolean }): boolean => {
    const user = users.get(viewerId);
    const kind = one.table === "interaction" ? "srih_interactions" : ENTITY_SET[one.table];
    return user !== undefined && !one.removed && userSeesRecord(user, kind, one.scope, one.sensitivity);
  };
  const factsOf = (id: string): Facts | undefined => facts.get(id);

  // Owner assignments: current when started and not ended (F-014 data-model section 2).
  const owners = new Map<string, Set<string>>();
  const addOwner = (stakeholderId: string, userId: string) => owners.set(stakeholderId, (owners.get(stakeholderId) ?? new Set()).add(userId));
  for (const row of earlierRows.filter((candidate) => entitySetOf(candidate) === "srih_relationshipassignments")) {
    const form = row.mockSeedForm;
    const isOwnerType = form.srih_assignmenttype === "primary-owner" || form.srih_assignmenttype === "secondary";
    const started = String(form.srih_start) <= TODAY;
    const ended = form.srih_end !== undefined && form.srih_end !== null && String(form.srih_end) <= TODAY;
    if (isOwnerType && started && !ended) addOwner(String(form._srih_stakeholder_value), String(form._srih_internaluser_value));
  }

  // ---------------------------------------------------------------------------------------------
  // The sources of items, as data-model.md section 4 lists them

  const sources: Source[] = [];
  for (const row of layout.activities) {
    const record = factsOf(row.recordId);
    if (!record) throw new Error(`activity-key-unknown-record ${row.recordId}`);
    sources.push({
      itemKind: "change", id: row.id, occurredMs: Date.parse(row.occurredOn), savedOrder: row.savedOrder, record, change: row.change, actorId: row.actorId,
      fieldNames: row.fieldNames, newValue: row.newValue, personId: row.personId, ownerRole: row.ownerRole,
      related: row.relatedTable && row.relatedId ? { table: row.relatedTable, id: row.relatedId } : null,
    });
  }
  const historyRows = [
    ...earlierRows.filter((row) => entitySetOf(row) === "srih_commitmenthistories").map((row) => ({
      id: String(row.mockSeedForm.srih_commitmenthistoryid), commitmentId: String(row.mockSeedForm._srih_commitment_value), field: String(row.mockSeedForm.srih_field),
      fromValue: (row.mockSeedForm.srih_fromvalue ?? null) as string | null, toValue: String(row.mockSeedForm.srih_tovalue), byId: String(row.mockSeedForm._srih_actedby_value), on: String(row.mockSeedForm.srih_actedon),
    })),
    ...layout.history.map((row) => ({ id: row.id, commitmentId: row.commitmentId, field: row.field as string, fromValue: row.fromValue, toValue: row.toValue, byId: row.byId, on: row.on })),
  ];
  for (const row of historyRows) {
    const record = commitments.get(row.commitmentId);
    if (!record) throw new Error(`activity-key-unknown-commitment ${row.commitmentId}`);
    // data-model.md section 2: a status row with nothing before it is the commitment's creation.
    const change: ChangeKind = row.field === "due-date" ? "due-date-changed" : row.field === "owner" ? "owner-changed" : row.fromValue === null ? "created" : "status-changed";
    sources.push({
      itemKind: "commitment-change", id: row.id, occurredMs: Date.parse(row.on), savedOrder: 0, record, change, actorId: row.byId, fieldNames: null,
      newValue: row.field === "owner" ? null : row.toValue, personId: row.field === "owner" ? row.toValue : null, ownerRole: null, related: null,
    });
  }
  // A commitment that is open and active is overdue from 00:00 Canberra on the day after its due date.
  for (const record of commitments.values()) {
    if (!record.active || !["open", "in-progress"].includes(record.status) || record.dueDate >= TODAY) continue;
    sources.push({
      itemKind: "overdue", id: overdueItemId(record.id, record.dueDate), occurredMs: canberraMidnight(dayBefore(record.dueDate, -1)), savedOrder: 0, record, change: "overdue", actorId: null,
      fieldNames: null, newValue: null, personId: null, ownerRole: null, related: null,
    });
  }
  const sends = new Map<string, typeof layout.mentions>();
  for (const row of layout.mentions) sends.set(row.mentionKey, [...(sends.get(row.mentionKey) ?? []), row]);
  for (const row of layout.mentions) {
    const record = factsOf(row.recordId)!;
    sources.push({
      itemKind: "mention", id: row.id, occurredMs: Date.parse(row.sentOn), savedOrder: row.number, record, change: null, actorId: row.authorId, fieldNames: null, newValue: null,
      personId: null, ownerRole: null, related: null, mention: { authorId: row.authorId, recipientIds: [row.recipientId] },
    });
  }

  // ---------------------------------------------------------------------------------------------
  // What one user sees

  const followedBy = (viewerId: string): Set<string> => new Set(layout.follows.filter((row) => row.followerId === viewerId && row.following).map((row) => row.recordId));
  const ownedBy = (viewerId: string): Set<string> => {
    const owned = new Set<string>();
    for (const [stakeholderId, ownerIds] of owners) if (ownerIds.has(viewerId)) owned.add(stakeholderId);
    for (const [issueId, ownerId] of issueOwners) if (ownerId === viewerId) owned.add(issueId);
    for (const record of commitments.values()) if (record.ownerId === viewerId) owned.add(record.id);
    return owned;
  };
  const openable = (viewerId: string, ids: Iterable<string>) => new Set([...ids].filter((id) => { const found = factsOf(id); return found !== undefined && mayOpen(viewerId, found); }));

  const sentenceOf = (viewerId: string, source: Source): string => {
    const actor = source.actorId === null ? "System" : source.actorId === viewerId ? "You" : nameOf(source.actorId);
    const record = `${source.record.name} (${source.record.table})`;
    const person = source.personId ? nameOf(source.personId) : "";
    const relatedName = source.related?.table === "interaction" ? interactionFacts.get(source.related.id)!.subject : source.related ? factsOf(source.related.id)!.name : "";
    if (source.mention) {
      if (source.mention.authorId !== viewerId) return `${nameOf(source.mention.authorId)} mentioned you on ${record}`;
      return `You mentioned ${joinWords(source.mention.recipientIds.map(nameOf))} on ${record}`;
    }
    switch (source.change) {
      case "created": return `${actor} added ${record}`;
      case "owner-added": return `${actor} made ${person} ${source.ownerRole === "secondary" ? "a secondary owner of" : "the primary owner of"} ${record}`;
      case "owner-removed": return `${actor} removed ${person} as ${source.ownerRole === "secondary" ? "a secondary owner of" : "primary owner of"} ${record}`;
      case "moved-organisation": return `${actor} moved ${record} to ${relatedName}`;
      case "interaction-confirmed": return `${actor} recorded a ${interactionFacts.get(source.related!.id)!.typeName} with ${record}: ${relatedName}`;
      case "details-updated": return fieldWords(source.fieldNames).length === 0 ? `${actor} updated ${record}` : `${actor} updated ${joinWords(fieldWords(source.fieldNames))} on ${record}`;
      case "status-changed": return `${actor} changed the status of ${record} to ${source.record.table === "commitment" ? COMMITMENT_STATUS_WORDS[source.newValue ?? ""] ?? source.newValue : source.newValue}`;
      case "owner-changed": return `${actor} made ${person} responsible for ${record}`;
      case "due-date-changed": return `${actor} changed the due date of ${record} to ${dateWords(source.newValue ?? "")}`;
      case "text-updated": return `${actor} updated the ${joinWords(fieldWords(source.fieldNames))} on ${record}`;
      case "stakeholder-linked": return `${actor} linked ${record} to ${relatedName}`;
      case "overdue": return `System: ${record} is overdue`;
      case "archived": return `${actor} archived ${record}`;
      default: throw new Error("activity-key-unknown-change");
    }
  };

  /** The item as the user sees it, or undefined when the record, its related record or the window leaves it out (FR-008, FR-009). */
  const viewOf = (viewerId: string, source: Source): ExpectedItem | undefined => {
    if (source.occurredMs < WINDOW_START || !mayOpen(viewerId, source.record)) return undefined;
    let badge = source.record.sensitivity;
    if (source.related) {
      const related = source.related.table === "interaction" ? interactionFacts.get(source.related.id) : factsOf(source.related.id);
      if (!related) return undefined;
      if (source.related.table === "interaction" && !(related as { confirmed: boolean }).confirmed) return undefined;
      if (!mayOpen(viewerId, source.related.table === "interaction" ? { ...(related as { scope: string; sensitivity: Sensitivity; removed: boolean }), table: "interaction" } : (related as Facts))) return undefined;
      badge = higherOf(badge, related.sensitivity);
    }
    return {
      itemKind: source.itemKind, id: source.id, words: sentenceOf(viewerId, source), badge, link: PATH_OF[source.record.table](source.record.id),
      ...(source.actorId === null && source.itemKind !== "mention" ? { systemEntry: true } : {}),
    };
  };

  const byNewest = (first: Source, second: Source) => second.occurredMs - first.occurredMs || second.savedOrder - first.savedOrder
    || first.itemKind.localeCompare(second.itemKind) || first.id.localeCompare(second.id);

  /** The caller's own sends, one item for each send (id: the send's key). */
  const sentItems = (viewerId: string): Source[] => [...sends.values()].flatMap((rows) => {
    const first = rows[0];
    if (first.authorId !== viewerId) return [];
    const record = factsOf(first.recordId)!;
    const recipientIds = rows.filter((row) => mayOpen(row.recipientId, record)).map((row) => row.recipientId);
    return recipientIds.length === 0 ? [] : [{
      itemKind: "mention" as const, id: first.mentionKey, occurredMs: Date.parse(first.sentOn), savedOrder: first.number, record, change: null, actorId: viewerId,
      fieldNames: null, newValue: null, personId: null, ownerRole: null, related: null, mention: { authorId: viewerId, recipientIds },
    }];
  });

  const feedsOf = (viewerId: string): Record<Filter, ExpectedItem[]> => {
    const followed = openable(viewerId, followedBy(viewerId));
    const owned = openable(viewerId, ownedBy(viewerId));
    const activityOn = (ids: ReadonlySet<string>) => sources.filter((source) => source.itemKind === "change" && ids.has(source.record.id));
    const ownedSources = [...activityOn(owned), ...sources.filter((source) => source.itemKind !== "change" && source.itemKind !== "mention" && owned.has(source.record.id))];
    const toMe = sources.filter((source) => source.mention && source.mention.recipientIds.includes(viewerId));
    const render = (picked: Source[]): ExpectedItem[] => {
      const unique = new Map(picked.map((source) => [`${source.itemKind}:${source.id}`, source]));
      return [...unique.values()].sort(byNewest).flatMap((source) => { const item = viewOf(viewerId, source); return item ? [item] : []; });
    };
    return {
      all: render([...activityOn(new Set([...followed, ...owned])), ...ownedSources.filter((source) => source.itemKind !== "change"), ...toMe, ...sentItems(viewerId)]),
      followed: render(activityOn(followed)),
      owned: render(ownedSources),
      mentioned: render(toMe),
    };
  };

  const recordActivityOf = (viewerId: string, record: Facts) => {
    if (!mayOpen(viewerId, record)) return { record: record.id, items: [], notFound: true };
    const picked = sources.filter((source) => source.itemKind !== "mention" && source.record.id === record.id).sort(byNewest);
    return { record: record.id, items: picked.flatMap((source) => { const item = viewOf(viewerId, source); return item ? [item] : []; }) };
  };

  // ---------------------------------------------------------------------------------------------
  // Noted marks, follows and mentions: what each user is told

  const resolveRecord = (alias: string): Facts => layout.records[alias] ?? (() => { throw new Error(`activity-key-unknown-record ${alias}`); })();
  /** The item a label names, as the viewer holds it: a sent mention is the author's item under the send's key, the recipient's under their own row. */
  const itemOf = (label: string, viewerId: string): { kind: ItemKind; id: string; authorId: string | null; record: Facts } | undefined => {
    if (label.startsWith("overdue:")) {
      const record = commitments.get(resolveRecord(label.slice(8)).id)!;
      return { kind: "overdue", id: overdueItemId(record.id, record.dueDate), authorId: null, record };
    }
    if (label.startsWith("mention:")) {
      const rows = layout.mentions.filter((row) => row.label === label);
      const mine = rows.find((row) => row.recipientId === viewerId);
      if (mine) return { kind: "mention", id: mine.id, authorId: mine.authorId, record: factsOf(mine.recordId)! };
      return rows[0]?.authorId === viewerId ? { kind: "mention", id: rows[0].mentionKey, authorId: viewerId, record: factsOf(rows[0].recordId)! } : undefined;
    }
    const change = layout.activities.find((row) => row.label === label) ?? undefined;
    if (change) return { kind: "change", id: change.id, authorId: change.actorId, record: factsOf(change.recordId)! };
    const history = layout.history.find((row) => row.label === label);
    return history ? { kind: "commitment-change", id: history.id, authorId: history.byId, record: factsOf(history.commitmentId)! } : undefined;
  };

  const notedViewOf = (label: string, viewerId: string): NotedView => {
    const item = itemOf(label, viewerId);
    if (!item) throw new Error(`activity-key-no-item ${label}`);
    const marksOn = (kind: ItemKind, id: string) => layout.marks.filter((mark) => mark.noted && mark.itemKind === kind && mark.itemId === id);
    if (item.authorId === viewerId) {
      // The author sees each colleague who noted the item and may still open its record, oldest first, at most 50 (FR-020, R-10).
      const rows = label.startsWith("mention:") ? layout.mentions.filter((row) => row.label === label) : [];
      const marks = rows.length > 0 ? rows.flatMap((row) => marksOn("mention", row.id)) : marksOn(item.kind, item.id);
      const noters = marks.filter((mark) => mayOpen(mark.notedById, item.record)).sort((first, second) => first.notedOn.localeCompare(second.notedOn)).slice(0, 50).map((mark) => mark.notedById);
      return { itemId: item.id, viewer: viewerId, sees: "noted-by-list", notedBy: noters };
    }
    const own = marksOn(item.kind, item.id).some((mark) => mark.notedById === viewerId);
    return { itemId: item.id, viewer: viewerId, sees: own ? "own-mark-only" : "nothing" };
  };

  const attemptOf = (viewerId: string, planned: PlannedAttempt, allIds: ReadonlySet<string>): Attempt => {
    const refused = (status: Refusal["status"], type: string, field?: string): Pick<Attempt, "outcome" | "refusal"> => ({ outcome: "refused", refusal: { status, type, ...(field ? { field } : {}) } });
    if (planned.action === "mark" || planned.action === "unmark") {
      const item = itemOf(planned.item!, viewerId);
      if (!item) throw new Error(`activity-key-no-item ${planned.item}`);
      const base = { action: planned.action, target: item.id };
      if (!allIds.has(item.id)) return { ...base, ...refused(404, NOT_FOUND) };
      if (planned.action === "mark" && item.authorId === viewerId) return { ...base, ...refused(400, BAD_REQUEST, "item") };
      return { ...base, outcome: "done" };
    }
    const record = resolveRecord(planned.target!);
    const base = { action: planned.action, target: record.id };
    if (planned.action === "follow" || planned.action === "follow-twice" || planned.action === "stop-following") {
      if (!FOLLOWABLE.includes(record.table)) return { ...base, ...refused(400, BAD_REQUEST, "kind") };
      if (!mayOpen(viewerId, record)) return { ...base, ...refused(404, NOT_FOUND) };
      // One row for each user and record, ever: following again or stopping changes that row and adds none (R-05, R-06).
      return { ...base, outcome: "done", rowsAfter: 1 };
    }
    // A mention: one to ten colleagues; each is sent when an active colleague who may open the record, else not sent (FR-016).
    const recipients = (planned.recipients ?? []).map((alias) => layout.userIds[alias]);
    if (recipients.length < 1 || recipients.length > 10) return { ...base, ...refused(400, BAD_REQUEST, "colleagues") };
    if (!mayOpen(viewerId, record)) return { ...base, ...refused(404, NOT_FOUND) };
    const leavers = new Set(plan.leavers.map((alias) => layout.userIds[alias]));
    const sent = recipients.filter((id) => !leavers.has(id) && mayOpen(id, record));
    const sameRecord = layout.mentions.filter((row) => row.authorId === viewerId && row.recordId === record.id && sent.includes(row.recipientId));
    // The same colleague reached again on the same Canberra day keeps the one row; an earlier day's row stays (DEC-F035-11).
    const today = canberraDayOf(`${TODAY}T03:00:00Z`);
    const earlierDays = sameRecord.filter((row) => canberraDayOf(row.sentOn) !== today).length;
    return { ...base, outcome: "done", sent, notSent: recipients.filter((id) => !sent.includes(id)), rowsAfter: earlierDays + sent.length };
  };

  // ---------------------------------------------------------------------------------------------
  // The entries, one for each case and seeded user who tests it

  const opinionNames = opinionFieldNames();
  const textsOf = (alias: string): string[] => {
    const id = layout.records[alias]?.id ?? layout.interactions[alias]?.id;
    const own = earlierRows.filter((row) => [row.mockSeedForm.srih_issueid, row.mockSeedForm.srih_commitmentid, row.mockSeedForm.srih_interactionid, row.mockSeedForm.contactid, row.mockSeedForm.accountid].includes(id));
    const assessed = earlierRows.filter((row) => entitySetOf(row) === "srih_assessments" && row.mockSeedForm._srih_stakeholder_value === id).map((row) => String(row.mockSeedForm.srih_comment ?? ""));
    const closure = earlierRows.filter((row) => entitySetOf(row) === "srih_commitmenthistories" && row.mockSeedForm._srih_commitment_value === id).map((row) => String(row.mockSeedForm.srih_closurenote ?? ""));
    return [...own.flatMap((row) => TEXT_COLUMNS.map((column) => String(row.mockSeedForm[column] ?? ""))), ...assessed.slice(0, 5), ...closure].filter((text) => text.length >= 8);
  };
  const neverSeenOf = (viewerId: string, feeds: Record<Filter, ExpectedItem[]>, wanted: NonNullable<PlannedCase["neverSeen"]>) => {
    const seenIds = new Set(sources.filter((source) => feeds.all.some((item) => item.id === source.id)).flatMap((source) => [source.record.id, source.related?.id ?? ""]));
    const seenWords = feeds.all.map((item) => item.words).join(" | ");
    const idOf = (alias: string): string => alias.startsWith("capture:") ? plan.captureItems[Number(alias.slice(8))] : layout.records[alias]?.id ?? layout.interactions[alias]?.id ?? (() => { throw new Error(`activity-key-unknown-alias ${alias}`); })();
    const records = (wanted.records ?? []).map(idOf).filter((id) => !seenIds.has(id));
    const canaries = (wanted.canaries ?? []).filter((canary) => !seenWords.includes(canary));
    const texts = [...new Set((wanted.textsOf ?? []).flatMap(textsOf))].filter((text) => !seenWords.includes(text));
    return {
      ...(records.length > 0 ? { records: [...new Set(records)] } : {}), ...(wanted.fieldNames ? { fieldNames: opinionNames } : {}),
      ...(canaries.length > 0 ? { canaries } : {}), ...(texts.length > 0 ? { texts } : {}),
    };
  };

  const connectorTestOf = (planned: PlannedCase) => `CON-08 on SYS-006: the rows of ${planned.caseId} read back as the key says (entries, follows, mentions, marks); nothing of it is held by a mock.`;
  const entries: Entry[] = plan.cases.flatMap((planned) => planned.users.map((alias): Entry => {
    const viewerId = layout.userIds[alias];
    const feeds = feedsOf(viewerId);
    const expected: Expected = {};
    if (planned.feeds) expected.feeds = feeds;
    if (planned.pages) { expected.pages = Math.ceil(feeds.all.length / 20); expected.complete = true; }
    if (planned.records) expected.recordActivity = planned.records.map((name) => recordActivityOf(viewerId, resolveRecord(name)));
    if (planned.following) expected.following = [...openable(viewerId, followedBy(viewerId))].sort();
    const attempts = (planned.attempts ?? []).filter((one) => one.user === alias).map((one) => attemptOf(viewerId, one, new Set(feeds.all.map((item) => item.id))));
    if (attempts.length > 0) expected.attempts = attempts;
    const views = (planned.notedViews ?? []).filter((one) => one.viewers.includes(alias)).map((one) => notedViewOf(one.item, viewerId));
    if (views.length > 0) expected.notedViews = views;
    if (planned.neverSeen) {
      const never = neverSeenOf(viewerId, feeds, planned.neverSeen);
      if (Object.keys(never).length > 0) expected.neverSeen = never;
    }
    return { caseId: planned.caseId, seededUser: viewerId, backend: "SYS-006", connectorTest: connectorTestOf(planned), notInMocks: true, expected };
  }));

  return {
    packVersion: inputs.packVersion, calendarAnchorT: TODAY, windowDays: 30,
    counts: {
      activity: layout.activities.length, follow: layout.follows.length, mention: layout.mentions.length, notedMark: layout.marks.length,
      commitmentHistory: layout.history.length, interaction: 1,
    },
    entries,
  };
}
