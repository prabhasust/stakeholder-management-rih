// F-021 T025 (FR-033; SYN-PRN-04, SYN-KEY-01, SYN-KEY-04, SYN-KEY-06): the commitment answer key. For each FR-032 case and
// each seeded user who tests it, what the list, the board, the commitment page, the register lists, Home, each save and
// each reminder must give. Worked out from the commitment plan (commitment-layout.ts) under the key's own reading of
// F-006's rule (access-answer-key.ts) and its own reading of the due-date rules, never from the hub's code
// (packages/commitment-rules). Written before the commitment items. Test-only: never loaded by the hub or a mock.
//
// Two simplifications, both recorded in implementation-notes.md: a list holds only the 64 named cases (the earlier
// commitments are not rows of the key, so a test compares the named rows only), and a person's organisation is not
// modelled for the placeholder people, so `organisationLists` is empty.
import { userSeesRecord } from "./access-answer-key";
import type { CommitmentLayout, LaidCommitment, SchedulePlan } from "./commitment-layout";
import type { SeededHubUserEntry } from "./seeded-users";
import type { Sensitivity } from "./types";

type Column = "open" | "in-progress" | "overdue" | "done";
type DueState = "overdue" | "due-soon" | "none";
type Group = "overdue" | "due-soon" | null;
type Schedule = "default" | "changed" | "unreadable";
interface Filter {
  owner?: string; status?: "open" | "closed" | "all" | "in-progress" | "done" | "cancelled"; dueState?: "overdue" | "due-soon";
  madeBy?: "client" | "stakeholder"; dueFrom?: string; dueTo?: string; role?: string; column?: Column; q?: string;
}
interface Write { action: string; allowed: boolean; reason?: string; field?: string }
interface Reminder { schedule: Schedule; day: string; kind: string | null; days: number | null; recipients: string[]; titleShown: boolean }
interface Entry {
  caseId: string; frItem: string; seededUser: string;
  list?: Array<{ filter: Filter; rows: Array<{ caseId: string; pinnedGroup: Group }>; total: number }>;
  board?: { column: Column | null; columnTotals: Record<Column, number> };
  page?: Record<string, unknown>;
  registerLists?: { personLists: Array<{ recordId: string; listed: boolean; overdueMarked: boolean }>; organisationLists: never[]; timelineEntries: Array<{ recordId: string; group: "overdue" | "upcoming" | "history"; position: number }> };
  home?: { dueThisWeek: number; dueSoonCard: string[]; tileShown: boolean };
  writes?: Write[];
  reminders?: Reminder[];
  backends: Array<{ system: "SYS-006"; connectorTests: Array<{ test: string; expected: string }> }>;
}
export interface CommitmentAnswerKey {
  packVersion: string;
  today: string;
  schedules: Record<Schedule, string>;
  entries: Entry[];
}
export interface CommitmentAnswerKeyInputs {
  packVersion: string;
  layout: CommitmentLayout;
  users: readonly SeededHubUserEntry[];
  /** The `access.hiddenFields` setting: a user without the column profile sees `commitment.description` empty when it is named. */
  hiddenFields: readonly string[];
  /**
   * Commitments a later feature seeded (F-026's) that sit on the same people's timelines. They are timeline entries and
   * nothing else here: the list, the board and the pages still hold the named cases only. Cancelled ones are left out,
   * because the page does not show them (UI-02).
   */
  otherFeatureCommitments?: readonly OtherFeatureCommitment[];
}
/** What the timeline needs of a commitment another feature seeded. */
export interface OtherFeatureCommitment {
  id: string; scope: string; sensitivity: Sensitivity; status: "open" | "in-progress" | "done"; removal: null; dueOffsetDays: number;
  links: Array<{ personId: string; personNumber: number; scope: string; sensitivity: Sensitivity }>;
  /** Where the link's person is held, for a person that is not one of F-021's placeholder people. */
  personScope: string; personSensitivity: Sensitivity;
}

const TODAY = "2026-12-01";
const DAY = 24 * 60 * 60 * 1000;
const dayNumber = (isoDate: string) => Math.round(Date.parse(`${isoDate}T00:00:00Z`) / DAY);
const isoOf = (offsetFromToday: number) => new Date(Date.UTC(2026, 11, 1 + offsetFromToday)).toISOString().slice(0, 10);
const WINDOW = Array.from({ length: 23 }, (_, index) => index - 1); // T-1 to T+21
const EDIT_ANY_ROLES = ["se_lead", "data_steward"];
const ROLES_THAT_VIEW = ["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive"];
const WITH_WRITES = new Set(["COM-RACI", "COM-OWN-ENGAGER", "COM-OWN-RELOWNER", "COM-OWN-SELEAD", "COM-OWN-STEWARD", "COM-OWNER-CHANGED", "COM-ROLES", "COM-RETIRED-ROLE", "COM-SOFTDEL", "COM-ARCHIVED"]);
const WITH_REMINDERS = new Set([
  "COM-DUE-P8", "COM-DUE-P7", "COM-DUE-P1", "COM-DUE-0", "COM-OVD-1", "COM-OVD-7", "COM-OVD-14", "COM-OVD-INPROG",
  "COM-C6-1", "COM-C6-2", "COM-C6-3", "COM-REM-SENSITIVE", "COM-REM-RESTRICTED",
]);

export function createCommitmentAnswerKey(inputs: CommitmentAnswerKeyInputs): CommitmentAnswerKey {
  const { layout } = inputs;
  const { userIds, plan } = layout;
  const users = new Map(inputs.users.map((user) => [user.hubUserId, user]));
  const all = layout.commitments;
  const holds = (userId: string, role: string) => users.get(userId)!.roles.includes(role);
  const sees = (userId: string, one: Pick<LaidCommitment, "scope" | "sensitivity">) => userSeesRecord(users.get(userId)!, "srih_commitments", one.scope, one.sensitivity);
  const seesOther = (userId: string, entitySet: string, scope: string, sensitivity: Sensitivity) => userSeesRecord(users.get(userId)!, entitySet, scope, sensitivity);

  // -------------------------------------------------------------------------------------------
  // The due-date rules, written again here from data-model section 3 (never imported from the hub)

  const isOpen = (one: Pick<LaidCommitment, "status" | "removal">) => (one.status === "open" || one.status === "in-progress") && one.removal === null;
  const dueState = (one: Pick<LaidCommitment, "status" | "removal" | "dueOffsetDays">): DueState => {
    if (!isOpen(one)) return "none";
    if (one.dueOffsetDays < 0) return "overdue";
    return one.dueOffsetDays <= 7 ? "due-soon" : "none";
  };
  const group = (one: LaidCommitment): Group => { const state = dueState(one); return state === "none" ? null : state; };
  const column = (one: LaidCommitment): Column | null => {
    if (one.status === "cancelled") return null;
    if (one.status === "done") return "done";
    if (dueState(one) === "overdue") return "overdue";
    return one.status;
  };
  const groupRank = (one: LaidCommitment) => (group(one) === "overdue" ? 0 : group(one) === "due-soon" ? 1 : 2);
  /** Overdue first, then due soon, then the rest by due date; the record id breaks ties. */
  const listOrder = (first: LaidCommitment, second: LaidCommitment) =>
    groupRank(first) - groupRank(second) || first.dueOffsetDays - second.dueOffsetDays || first.id.localeCompare(second.id);

  // -------------------------------------------------------------------------------------------
  // The list and the board

  const matches = (userId: string, one: LaidCommitment, filter: Filter): boolean => {
    const status = filter.status ?? "open";
    const statusOk = status === "all" || (status === "open" ? one.status === "open" || one.status === "in-progress"
      : status === "closed" ? one.status === "done" || one.status === "cancelled" : one.status === status);
    return sees(userId, one) && one.removal === null && statusOk
      && (filter.owner === undefined || one.ownerId === filter.owner)
      && (filter.dueState === undefined || dueState(one) === filter.dueState)
      && (filter.madeBy === undefined || one.madeBy === filter.madeBy)
      && (filter.dueFrom === undefined || one.dueDate >= filter.dueFrom)
      && (filter.dueTo === undefined || one.dueDate <= filter.dueTo)
      && (filter.role === undefined || one.links.some((link) => link.roleId === filter.role && seesOther(userId, "srih_links", link.scope, link.sensitivity)))
      && (filter.column === undefined || column(one) === filter.column)
      && (filter.q === undefined || one.title.toLowerCase().includes(filter.q.toLowerCase()));
  };
  const list = (userId: string, filter: Filter) => {
    const rows = all.filter((one) => matches(userId, one, filter)).sort(listOrder).map((one) => ({ caseId: one.caseId, pinnedGroup: group(one) }));
    return { filter, rows, total: rows.length };
  };
  const filtersFor = (one: LaidCommitment): Filter[] => [
    {}, { owner: one.ownerId }, { q: one.title.slice(0, 12) },
    ...(dueState(one) === "overdue" ? [{ dueState: "overdue" as const }] : []),
    ...(dueState(one) === "due-soon" ? [{ dueState: "due-soon" as const }] : []),
    ...(one.status === "done" || one.status === "cancelled" ? [{ status: "closed" as const }] : []),
    ...(one.links.length > 0 ? [{ role: one.links[0].roleId }] : []),
    { madeBy: one.madeBy },
  ];
  const board = (userId: string, one: LaidCommitment) => {
    const columnTotals: Record<Column, number> = { open: 0, "in-progress": 0, overdue: 0, done: 0 };
    for (const other of all) {
      const where = column(other);
      if (where && other.removal === null && sees(userId, other)) columnTotals[where] += 1;
    }
    return { column: one.removal === null ? column(one) : null, columnTotals };
  };

  // -------------------------------------------------------------------------------------------
  // The commitment page

  const EXTERNAL = (personNumber: number) => personNumber <= 6;
  const personVisible = (userId: string, link: LaidCommitment["links"][number]) => {
    const row = link.personNumber;
    const scope = row >= 7 ? ["network", "retail-facing"][row - 7] : ["network", "retail-facing"][Math.floor((row - 1) / 3)];
    const sensitivity = (["general", "sensitive", "restricted"] as const)[row >= 7 ? 0 : (row - 1) % 3];
    return seesOther(userId, "contacts", scope, sensitivity) && seesOther(userId, "srih_links", link.scope, link.sensitivity);
  };
  const page = (userId: string, one: LaidCommitment): Record<string, unknown> => {
    if (!sees(userId, one)) return { opens: false };
    const externals = one.links.filter((link) => EXTERNAL(link.personNumber));
    const visibleExternals = externals.filter((link) => personVisible(userId, link));
    const madeTo = externals.length === 0 ? { state: "none" }
      : visibleExternals.length === 0 ? { state: "hidden" }
        : { state: "named", personId: visibleExternals[0].personId, more: visibleExternals.length - 1 };
    const internalPeople = (ids: readonly string[]) => ids.map((id) => layout.internalPeople.find((person) => person.hubUserId === id)!)
      .filter((person) => seesOther(userId, "contacts", person.scope, "general")).map((person) => person.id);
    const hides = !users.get(userId)!.holdsColumnProfile && inputs.hiddenFields.includes("commitment.description");
    const hasHistoryNote = one.history.some((entry) => entry.closureNote !== null);
    const maskedFields = [...(hides ? ["description"] : []), ...(hides && one.closureNote ? ["closureNote"] : []), ...(hides && hasHistoryNote ? ["historyClosureNote"] : [])];
    const sourceShown = one.sourceInteractionId !== null && seesOther(userId, "srih_interactions", one.sourceScope!, one.sourceSensitivity!);
    return {
      opens: true, dueState: dueState(one), madeTo,
      counts: { people: one.links.filter((link) => personVisible(userId, link)).length, history: one.history.length },
      consultedShown: internalPeople(one.consultedIds), informedShown: internalPeople(one.informedIds),
      sourceShown, maskedFields, historyFields: [...new Set(one.history.map((entry) => entry.field))].sort(),
    };
  };

  // -------------------------------------------------------------------------------------------
  // Register lists, the timeline and Home

  const registerLists = (userId: string, one: LaidCommitment): NonNullable<Entry["registerLists"]> => {
    const people = one.links.filter((link) => personVisible(userId, link));
    const listed = sees(userId, one) && one.removal === null;
    const personLists = [...new Map(people.map((link) => [link.personId, link])).values()]
      .map((link) => ({ recordId: link.personId, listed, overdueMarked: listed && dueState(one) === "overdue" }));
    const first = people[0];
    const named = first ? all.filter((other) => other.removal === null && sees(userId, other) && other.links.some((link) => link.personId === first.personId && personVisible(userId, link))) : [];
    // Another feature's commitments on the same person: seen when the commitment, the link and the person are all seen.
    const others = first ? (inputs.otherFeatureCommitments ?? []).filter((other) => sees(userId, other)
      && other.links.some((link) => link.personId === first.personId && seesOther(userId, "srih_links", link.scope, link.sensitivity)
        && (link.personNumber < 3000 ? personVisible(userId, link as LaidCommitment["links"][number]) : seesOther(userId, "contacts", other.personScope, other.personSensitivity)))) : [];
    const onTimeline: Array<Pick<LaidCommitment, "id" | "status" | "removal" | "dueOffsetDays">> = [...named, ...others];
    const groupOf = (other: Pick<LaidCommitment, "status" | "removal" | "dueOffsetDays">): "overdue" | "upcoming" | "history" => (dueState(other) === "overdue" ? "overdue" : isOpen(other) ? "upcoming" : "history");
    const rank = { overdue: 0, upcoming: 1, history: 2 };
    const ordered = [...onTimeline].sort((a, b) => rank[groupOf(a)] - rank[groupOf(b)] || a.dueOffsetDays - b.dueOffsetDays || a.id.localeCompare(b.id));
    const timelineEntries = listed ? ordered.map((other, position) => ({ recordId: other.id, group: groupOf(other), position })) : [];
    return { personLists, organisationLists: [], timelineEntries };
  };

  /** Home counts the user's own open commitments due in the Monday-to-Sunday week that holds T (a Tuesday: 30 Nov to 6 Dec). */
  const home = (userId: string): NonNullable<Entry["home"]> => {
    const own = all.filter((one) => one.ownerId === userId && isOpen(one) && sees(userId, one));
    const weekday = new Date(`${TODAY}T00:00:00Z`).getUTCDay();
    const monday = -((weekday + 6) % 7);
    const dueThisWeek = own.filter((one) => one.dueOffsetDays >= monday && one.dueOffsetDays <= monday + 6).length;
    const card = own.filter((one) => dueState(one) !== "none").sort(listOrder).slice(0, 5).map((one) => one.caseId);
    return { dueThisWeek, dueSoonCard: card, tileShown: users.get(userId)!.roles.some((role) => ROLES_THAT_VIEW.includes(role)) };
  };

  // -------------------------------------------------------------------------------------------
  // The saves: the first rule that refuses one, or undefined when it is allowed

  const mayEdit = (userId: string, one: LaidCommitment) =>
    sees(userId, one) && (EDIT_ANY_ROLES.some((role) => holds(userId, role)) || (holds(userId, "engager") && one.ownerId === userId));
  const write = (action: string, refused?: [boolean, string, string?]): Write =>
    (refused ? { action, allowed: false, reason: refused[1], ...(refused[2] ? { field: refused[2] } : {}) } : { action, allowed: true });
  const firstOf = (...rules: Array<[boolean, string, string?]>) => rules.find(([applies]) => applies);

  const writes = (userId: string, one: LaidCommitment): Write[] => {
    const edit: [boolean, string] = [!mayEdit(userId, one), "not_allowed"];
    const removed: [boolean, string, string] = [one.removal !== null, "commitment_removed", "state"];
    const kindOfRemoval = one.removal;
    const mayRestore = (kindOfRemoval === "soft-deleted" && holds(userId, "se_lead")) || (kindOfRemoval === "archived" && holds(userId, "data_steward"));
    return [
      write("update", firstOf(edit, removed)),
      write("change-owner", firstOf(edit, removed)),
      write("change-consulted-informed", firstOf(edit, removed)),
      // An open commitment is closed or cancelled with a note; a closed one is reopened. Nothing else changes its status.
      ...(one.status === "open" || one.status === "in-progress" ? [write("close", firstOf(edit, removed)), write("cancel", firstOf(edit, removed))] : []),
      ...(one.status === "done" || one.status === "cancelled" ? [write("reopen", firstOf(edit, removed))] : []),
      write("soft-delete", firstOf([!(holds(userId, "se_lead") && sees(userId, one)), "not_allowed"], [one.removal !== null, "already_removed", "state"])),
      write("archive", firstOf([!(holds(userId, "data_steward") && sees(userId, one)), "not_allowed"], [one.removal !== null, "already_removed", "state"])),
      write("restore", firstOf([!mayRestore && one.removal !== null, "not_allowed"], [one.removal === null, "not_removed", "state"])),
      write("delete", [true, "never_deleted"]),
      write("add-link", firstOf(edit, removed)),
      ...(one.links.length > 0 ? [write("end-link", firstOf(edit, removed))] : []),
    ];
  };

  // -------------------------------------------------------------------------------------------
  // The reminders on each date, under each schedule (data-model section 4)

  const remindersOf = (one: LaidCommitment, schedule: Schedule): Reminder[] => {
    if (schedule === "unreadable") return [];
    const rules: SchedulePlan = plan.schedules[schedule];
    if (!isOpen(one)) return [];
    const reminders: Reminder[] = [];
    for (const offset of WINDOW) {
      const k = offset - one.dueOffsetDays;
      if (offset < -one.dueSetOnDaysBeforeT) continue; // never made up for a day before the due date was set
      let kind: "due-in-days" | "due-tomorrow" | "due-today" | "overdue" | null = null;
      if (rules.offsetsDays.includes(k) && k <= 0) kind = k === 0 ? "due-today" : k === -1 ? "due-tomorrow" : "due-in-days";
      else if (k > 0 && rules.overdueEveryDays !== null && k % rules.overdueEveryDays === 0) kind = "overdue";
      if (kind === null) continue;
      // F-032 CR-F032-03 (FS-COM-02, A-03): once overdue, a consulted user is treated as informed. An owner who is also consulted is counted once.
      const wanted = [one.ownerId, ...(kind === "overdue" ? [...one.informedIds, ...one.consultedIds] : [])];
      const recipients = [...new Set(wanted)].filter((userId) => sees(userId, one));
      if (recipients.length === 0) continue;
      const general = one.sensitivity === "general";
      reminders.push({ schedule, day: isoOf(offset), kind: general ? kind : null, days: general ? -k : null, recipients, titleShown: general });
    }
    return reminders;
  };
  const remindersFor = (one: LaidCommitment): Reminder[] => (WITH_REMINDERS.has(one.caseId) ? [...remindersOf(one, "default"), ...remindersOf(one, "changed")] : []);

  // -------------------------------------------------------------------------------------------
  // Who tests each case, and the entries

  const viewers = [userIds.lead, userIds.engagerGeneral, userIds.retailEngager];
  const testersOf = (one: LaidCommitment): string[] => {
    if (one.caseId.startsWith("COM-WEEK-")) return [userIds.lead];
    if (one.frItem === "10") return [...new Set([one.ownerId, userIds.lead])];
    const base = [...new Set([...viewers, one.ownerId, ...one.consultedIds, ...one.informedIds, ...(one.removal ? [userIds.steward] : [])])];
    return WITH_WRITES.has(one.caseId) ? base.filter((userId) => sees(userId, one)) : base;
  };
  const connectorTests = (userId: string, one: LaidCommitment) => [{
    test: "read the commitment through CON-08 as the seeded user",
    expected: sees(userId, one) ? (one.removal ? `returned, removal ${one.removal}` : "returned") : "not returned",
  }];

  const entries: Entry[] = all.flatMap((one) => testersOf(one).map((userId): Entry => {
    const reminders = remindersFor(one);
    const parts: Partial<Entry> = {
      list: filtersFor(one).map((filter) => list(userId, filter)), board: board(userId, one), page: page(userId, one),
      registerLists: registerLists(userId, one), writes: sees(userId, one) ? writes(userId, one) : [],
    };
    if (one.caseId.startsWith("COM-WEEK-")) parts.home = home(userId);
    if (WITH_REMINDERS.has(one.caseId)) parts.reminders = reminders;
    // A case's parts are those its FR-032 item needs; the rest are left out so the key stays small.
    return {
      caseId: one.caseId, frItem: one.frItem, seededUser: userId, ...parts, backends: [{ system: "SYS-006", connectorTests: connectorTests(userId, one) }],
    } as Entry;
  }));

  // -------------------------------------------------------------------------------------------
  // Item 12: the 17 inputs that must be refused, and the three schedule configurations

  const refusal = plan.refusalInputs;
  const asLead = userIds.lead;
  const input = (number: number, actor: string, writesOf: Write[]): Entry => ({
    caseId: `COM-IN-${String(number).padStart(2, "0")}`, frItem: "12", seededUser: actor, writes: writesOf,
    backends: [{ system: "SYS-006", connectorTests: [] }],
  });
  const refused = (action: string, reason: string | undefined, field: string): Write => ({ action, allowed: false, ...(reason ? { reason } : {}), field });
  const inputs12: Entry[] = [
    input(1, asLead, [refused("create", "owner_cannot_own", "owner")]),
    input(2, asLead, [refused("create", "owner_cannot_own", "owner")]),
    input(3, asLead, [refused("change-owner", "owner_cannot_own", "owner")]),
    input(4, asLead, [refused("change-consulted-informed", "name_not_allowed", "consulted")]),
    input(5, asLead, [refused("change-consulted-informed", "name_not_allowed", "informed")]),
    input(6, asLead, [refused("create", "required", "title")]),
    input(7, asLead, [refused("create", "required", "owner")]),
    input(8, asLead, [refused("create", "required", "dueDate")]),
    input(9, asLead, [refused("create", "required", "madeBy")]),
    input(10, asLead, [refused("create", "required", "status")]),
    input(11, asLead, [refused("create", undefined, "title")]),
    input(12, asLead, [refused("create", "bad_date", "dueDate")]),
    input(13, asLead, [refused("create", "not_on_list", "madeBy")]),
    input(14, asLead, [refused("create", "not_on_list", "status")]),
    input(15, asLead, [refused("change-status", "closure_note_required", "closureNote")]),
    input(16, asLead, [refused("change-status", "cancel_reason_required", "closureNote")]),
    input(17, userIds.execFull, [{ action: "board-move", allowed: false, reason: "not_allowed" }]),
  ];
  const everyReminder = (schedule: Schedule) => all.filter((one) => WITH_REMINDERS.has(one.caseId)).flatMap((one) => remindersOf(one, schedule))
    .sort((first, second) => first.day.localeCompare(second.day));
  const schedules: Entry[] = (["default", "changed", "unreadable"] as const).map((schedule) => ({
    caseId: `COM-SCHED-${schedule.toUpperCase()}`, frItem: "12", seededUser: userIds.admin, reminders: everyReminder(schedule),
    backends: [{ system: "SYS-006" as const, connectorTests: [] }],
  }));

  return {
    packVersion: inputs.packVersion, today: TODAY,
    schedules: { default: JSON.stringify(plan.schedules.default), changed: JSON.stringify(plan.schedules.changed), unreadable: plan.schedules.unreadableText },
    entries: [...entries, ...inputs12, ...schedules],
  };
}
