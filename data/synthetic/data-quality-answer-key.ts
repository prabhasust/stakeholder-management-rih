// F-031 T033 (FR-026; SYN-KEY-01, SYN-KEY-04, SYN-KEY-06): the data quality answer key. For each seeded user type: the five Data
// quality lists and four measures (for the "mine" and "all" views), the record flags of the cases, the digest sections, the notice
// request, and the directory changes' expected status. It reads the records seed's final rows, the seeded users and the plan, and
// works every value out under its own reading of F-006's access rule (access-answer-key.ts) and of data-model.md sections 2 to 8,
// never from the hub's code or the generator's layout, so a defect in the hub cannot hide itself.
// Written before the items (the generation log says so). Test-only: never loaded by the hub or a mock (FR-026).
import { readFileSync } from "node:fs";
import { userSeesRecord } from "./access-answer-key";
import type { DataQualityCase, DataQualityPlan, Form, WorldRow } from "./data-quality-layout";
import { loadDataQualityPlan } from "./data-quality-layout";
import { RETIRED_ROLE_ID } from "./register-items";
import type { SeededHubUserEntry } from "./seeded-users";
import type { Sensitivity } from "./types";

const MARKER = "SYNTHETIC TEST DATA - F-031 data quality answer key. Not for loading into the hub or a mock.";
const DAY = 86_400_000;
const BUSINESS_ROLES = ["engager", "relationship_owner", "data_steward", "se_lead", "approver", "executive"];
const PAGE_ROLES = ["data_steward", "se_lead"];
const TWO_SCOPES = ["network", "retail-facing"];
const STALE_DAYS = 60;
const REVIEW_SOON_DAYS = 7;

type UserAlias = keyof DataQualityPlan["users"];
type StewardState = "named" | "none" | "left" | "no-role" | "cannot-open" | "not-stewarded";
type ReviewState = "overdue" | "due-today" | "not-due" | "none";
type StaleReason = "no-contact" | "moved" | "left";
type ListId = "reviews-due" | "stale" | "unverified" | "no-steward" | "leaver-handover";
const LIST_IDS: readonly ListId[] = ["reviews-due", "stale", "unverified", "no-steward", "leaver-handover"];

interface Measure { count: number; total: number; percent: number | null }
interface ListItem { caseId: string; reasons: string[] }

export interface DataQualityAnswerKey {
  marker: string;
  pack: { packVersion: string; calendarAnchorT: string; digestTimeAtT: string };
  users: Record<UserAlias, string>;
  cases: DataQualityCase[];
  dataQualityPage: Array<{ user: UserAlias; view: "mine" | "all" | "none"; refused: boolean; lists: Record<ListId, ListItem[]>; measures: Record<"completeness" | "currency" | "stewardCoverage" | "unverified", Measure> }>;
  recordFlags: Array<{ caseId: string; user: UserAlias; visible: boolean; stewardState: StewardState; reviewState: ReviewState; staleReasons: StaleReason[] }>;
  digests: Array<{
    user: UserAlias; refused: boolean; empty: boolean; whatChanged: Array<{ caseId: string; kind: "confirmed" | "changed" | "recertified" }>;
    whatIsOverdue: string[]; whatIsNext: string[]; newInteractionsByRole?: Array<{ roleName: string; retired: boolean; interactions: string[] }>; absentEverywhere: string[];
  }>;
  notices: Array<{ user: UserAlias; requested: boolean; channel: "teams" | "email" | null; digestDay: string | null }>;
  directoryChanges: Array<{ caseId: string; event: "left" | "moved" | "active"; expectedStatus: "active" | "moved" | "left"; handoverParts: string[] }>;
  counts: Record<"noSteward" | "stewardIneligible" | "reviewOverdue" | "positionOverdue" | "dueToday" | "reviewSoon" | "unverified" | "noPrimaryOwner" | "staleNoContact" | "externalMoved" | "externalLeft", number>;
}

export interface DataQualityKeyInputs {
  packVersion: string;
  /** T, as a calendar date. Every rule below works from it and from the dates the rows hold, never from a clock. */
  anchorT: string;
  users: readonly SeededHubUserEntry[];
  plan: DataQualityPlan;
  /** The records seed's rows, fault fixtures left out. */
  rows: readonly WorldRow[];
  /** Whether each directory account is enabled; an account the directory does not hold is treated as gone. */
  accountEnabled: ReadonlyMap<string, boolean>;
  cases: readonly DataQualityCase[];
  leaverParts: readonly string[];
}

// ---------------------------------------------------------------------------------------------
// Dates, in Canberra time where the rules ask for it

const canberra = new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Canberra", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23", weekday: "long" });
function canberraParts(instant: number): { date: string; time: string; weekday: string } {
  const parts = Object.fromEntries(canberra.formatToParts(new Date(instant)).map((part) => [part.type, part.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}`, weekday: String(parts.weekday).toLowerCase() };
}
/** The instant a Canberra wall-clock date and time falls on (daylight saving gives 11 or 10 hours ahead of UTC). */
function canberraInstant(date: string, time: string): number {
  const utc = Date.parse(`${date}T${time}:00Z`);
  const found = [11, 10].map((hours) => utc - hours * 3_600_000).find((instant) => canberraParts(instant).time === time && canberraParts(instant).date === date);
  if (found === undefined) throw new Error(`data-quality-key-no-canberra-instant ${date} ${time}`);
  return found;
}
const addDays = (date: string, days: number): string => new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);

/** The latest `day` at `time` Canberra time that is not after noon at T (data-model section 8, `digestTime`). */
function digestTimeOf(anchorT: string, day: string, time: string): number {
  const now = canberraInstant(anchorT, "12:00");
  for (let back = 0; back <= 7; back += 1) {
    const date = addDays(anchorT, -back);
    const candidate = canberraInstant(date, time);
    if (canberraParts(candidate).weekday === day && candidate <= now) return candidate;
  }
  throw new Error(`data-quality-key-no-digest-time ${day}`);
}

// ---------------------------------------------------------------------------------------------
// The key

const entitySetOf = (row: WorldRow) => String(row.mockSeedForm["@srih.entitySet"] ?? "");
const idColumnOf = (set: string): string => ({ contacts: "contactid", accounts: "accountid", srih_issues: "srih_issueid", srih_positions: "srih_positionid", srih_interactions: "srih_interactionid", srih_roles: "srih_roleid" })[set] ?? "";
const percentOf = (count: number, total: number): number | null => (total === 0 ? null : Math.round((count * 100) / total));
const measure = (count: number, total: number): Measure => ({ count, total, percent: percentOf(count, total) });
const uniqueSorted = <T extends string>(values: readonly T[]): T[] => [...new Set(values)].sort();
const byCase = (first: { caseId: string }, second: { caseId: string }) => first.caseId.localeCompare(second.caseId);

/** The key's own copy of data-model section 2: which column holds each field code of a completeness list. */
const FIELD_COLUMNS: Record<string, Record<string, string>> = {
  person: { organisation: "_parentcustomerid_value", positionTitle: "jobtitle", branch: "srih_branch", workEmail: "emailaddress1", workPhone: "telephone1", steward: "_srih_steward_value", nextReviewDate: "srih_nextreviewdate", responsiblePerson: "_srih_responsibleperson_value" },
  organisation: { organisationType: "srih_organisationtype", status: "srih_status", group: "_srih_group_value", parentOrganisation: "_parentaccountid_value", steward: "_srih_steward_value", nextReviewDate: "srih_nextreviewdate", responsiblePerson: "_srih_responsibleperson_value" },
  issue: { category: "_srih_category_value", status: "srih_status", responsiblePerson: "_srih_responsibleperson_value", steward: "_srih_steward_value" },
  position: { positionType: "srih_positiontype", issue: "_srih_issue_value", status: "srih_status", approver: "_srih_approver_value", responsiblePerson: "_srih_responsibleperson_value", steward: "_srih_steward_value", nextReviewDate: "srih_nextreviewdate" },
};
const TYPE_OF_SET: Record<string, string> = { contacts: "person", accounts: "organisation", srih_issues: "issue", srih_positions: "position" };
const filled = (value: unknown) => value !== undefined && value !== null && String(value).trim() !== "";

export function createDataQualityAnswerKey(inputs: DataQualityKeyInputs): DataQualityAnswerKey {
  const { anchorT, plan } = inputs;
  const rows = inputs.rows.filter((row) => !row.itemId.startsWith("FAULT-"));
  const userOf = (alias: UserAlias): SeededHubUserEntry => inputs.users.find((user) => user.hubUserId === plan.users[alias]) ?? (() => { throw new Error(`data-quality-key-no-user ${alias}`); })();
  const aliases = Object.keys(plan.users) as UserAlias[];
  const setRows = (set: string) => rows.filter((row) => entitySetOf(row) === set);
  const idOf = (row: WorldRow) => String(row.mockSeedForm[idColumnOf(entitySetOf(row))]);

  // ---- settings, read from the rows (data-model section 2)
  const settingValue = (key: string): string | undefined => setRows("srih_settings").find((row) => row.mockSeedForm.srih_key === key)?.mockSeedForm.srih_value as string | undefined;
  const completeness = (type: string): string[] => JSON.parse(settingValue(`dataQuality.completeness.${type}`) ?? "[]") as string[];
  const defaultChannel = (settingValue("notification.digest.defaultChannel") ?? "teams") as "teams" | "email";
  const defaultDay = (JSON.parse(settingValue("notification.digest.dayAndTime") ?? '{"day":"monday","time":"07:00"}') as { day: string; time: string });

  // ---- access: the key's own reading of F-006 for a seeded user
  const mayOpen = (user: SeededHubUserEntry, row: WorldRow): boolean => {
    if (!userSeesRecord(user, entitySetOf(row), row.scope, row.sensitivity as Sensitivity)) return false;
    const form = row.mockSeedForm;
    // F-022 RS-38 (on the base since the 18 Dec merge): a never-approved position is opened only by the users in its audience,
    // and by nobody when it has none (the key's copy of mocks/record-store/position-audience.ts, as access-answer-key.ts has).
    if (entitySetOf(row) === "srih_positions" && form.srih_status === "never-approved") {
      const audience = Array.isArray(form.srih_audience) ? form.srih_audience.map((id) => String(id).toLowerCase()) : [];
      if (!audience.includes(user.hubUserId.toLowerCase())) return false;
    }
    return !(entitySetOf(row) === "srih_interactions" && form.srih_status === "draft" && String(form._srih_responsibleperson_value) !== user.hubUserId);
  };
  const live = (row: WorldRow) => row.mockSeedForm.statecode === 0 && row.mockSeedForm.srih_removal === undefined;
  const isInternal = (row: WorldRow) => row.mockSeedForm.srih_persontype === "internal";
  const stewarded = rows.filter((row) => TYPE_OF_SET[entitySetOf(row)] !== undefined && live(row) && !isInternal(row));
  const stakeholders = stewarded.filter((row) => ["contacts", "accounts"].includes(entitySetOf(row)));
  const byId = new Map(rows.map((row) => [idOf(row), row]));

  // ---- case ids: a record's own case, or a plain id built from its row number
  const casesOfRecord = new Map<string, string[]>();
  for (const one of inputs.cases) casesOfRecord.set(one.recordId, [...(casesOfRecord.get(one.recordId) ?? []), one.caseId]);
  const TABLE_CODE: Record<string, string> = { contacts: "PER", accounts: "ORG", srih_issues: "ISS", srih_positions: "POS", srih_interactions: "INT" };
  const plainCase = (row: WorldRow) => `DQ-REC-${TABLE_CODE[entitySetOf(row)] ?? "ROW"}-${idOf(row).slice(-8).replace(/^0+/, "") || "0"}`;
  const caseOf = (row: WorldRow, prefer: "digest" | "page" = "page"): string => {
    const found = casesOfRecord.get(idOf(row)) ?? [];
    const digest = found.filter((caseId) => caseId.startsWith("DQ-DIGEST-"));
    const rest = found.filter((caseId) => !caseId.startsWith("DQ-DIGEST-"));
    return (prefer === "digest" ? [...digest, ...rest] : [...rest, ...digest])[0] ?? plainCase(row);
  };

  // ---- worked-out values (data-model section 3)
  const reviewDateOf = (row: WorldRow): string | undefined => (entitySetOf(row) === "srih_issues" ? undefined : (row.mockSeedForm.srih_nextreviewdate as string | undefined)?.slice(0, 10));
  const reviewState = (row: WorldRow, today = anchorT): ReviewState => {
    const date = reviewDateOf(row);
    return date === undefined ? "none" : date < today ? "overdue" : date === today ? "due-today" : "not-due";
  };
  const stewardState = (row: WorldRow): StewardState => {
    if (!live(row) || isInternal(row)) return "not-stewarded";
    const id = row.mockSeedForm._srih_steward_value;
    if (id === undefined) return "none";
    const steward = inputs.users.find((user) => user.hubUserId === id);
    if (inputs.accountEnabled.get(String(id)) !== true) return "left";
    if (steward === undefined || !steward.roles.includes("data_steward")) return "no-role";
    return userSeesRecord(steward, entitySetOf(row), row.scope, row.sensitivity as Sensitivity) ? "named" : "cannot-open";
  };
  const linksOf = (personId: string) => setRows("srih_links").filter((link) => link.mockSeedForm._srih_person_value === personId);
  /** The latest confirmed contact day with a person among the interactions the viewer may open (F-014's `lastContactOf`). */
  const lastContactOfPerson = (viewer: SeededHubUserEntry, personId: string): string | undefined => {
    const days = linksOf(personId).filter((link) => mayOpen(viewer, link)).flatMap((link) => {
      const meeting = byId.get(String(link.mockSeedForm._srih_artefact_value));
      return meeting !== undefined && live(meeting) && mayOpen(viewer, meeting) && meeting.mockSeedForm.srih_status === "confirmed" ? [String(meeting.mockSeedForm.srih_occurredat).slice(0, 10)] : [];
    });
    return days.sort().at(-1);
  };
  const lastContactOf = (viewer: SeededHubUserEntry, row: WorldRow): string | undefined => {
    if (entitySetOf(row) === "contacts") return lastContactOfPerson(viewer, idOf(row));
    // F-014's roll-up (A-06): the organisation's own people and the people of every unit under it, at any depth
    // (the store's "Under" query returns all descendants), as `rollUpsOf` reads them.
    const covered = new Set([idOf(row)]);
    const accounts = setRows("accounts");
    for (let grew = true; grew;) {
      grew = false;
      for (const unit of accounts) {
        const id = idOf(unit);
        if (!covered.has(id) && covered.has(String(unit.mockSeedForm._parentaccountid_value))) { covered.add(id); grew = true; }
      }
    }
    const people = setRows("contacts").filter((person) => covered.has(String(person.mockSeedForm._parentcustomerid_value)) && live(person) && mayOpen(viewer, person));
    return people.flatMap((person) => lastContactOfPerson(viewer, idOf(person)) ?? []).sort().at(-1);
  };
  const staleReasons = (viewer: SeededHubUserEntry, row: WorldRow): StaleReason[] => {
    const reasons: StaleReason[] = [];
    const last = lastContactOf(viewer, row);
    if (last === undefined || (Date.parse(`${anchorT}T00:00:00Z`) - Date.parse(`${last}T00:00:00Z`)) / DAY > STALE_DAYS) reasons.push("no-contact");
    if (entitySetOf(row) === "contacts" && row.mockSeedForm.srih_personstatus === "moved") reasons.push("moved");
    if (entitySetOf(row) === "contacts" && row.mockSeedForm.srih_personstatus === "left") reasons.push("left");
    return reasons;
  };
  const NO_STEWARD_REASON: Record<string, string> = { none: "no-steward", left: "steward-left", "no-role": "steward-no-role", "cannot-open": "steward-cannot-open" };

  // ---- the Data quality page for each user and view
  const emptyLists = (): Record<ListId, ListItem[]> => ({ "reviews-due": [], stale: [], unverified: [], "no-steward": [], "leaver-handover": [] });
  const zero = measure(0, 0);
  const pageOf = (alias: UserAlias, view: "mine" | "all") => {
    const user = userOf(alias);
    const lists = emptyLists();
    const visible = stewarded.filter((row) => mayOpen(user, row));
    const mine = (row: WorldRow) => view === "all" || row.mockSeedForm._srih_steward_value === user.hubUserId;
    for (const row of visible) {
      const caseId = caseOf(row);
      const type = TYPE_OF_SET[entitySetOf(row)];
      if (type !== "issue" && mine(row) && ["overdue", "due-today"].includes(reviewState(row))) lists["reviews-due"].push({ caseId, reasons: [reviewState(row) === "overdue" ? "review-overdue" : "review-due-today"] });
      if ((type === "person" || type === "organisation") && mine(row)) {
        const reasons = staleReasons(user, row);
        if (reasons.length > 0) lists.stale.push({ caseId, reasons });
        if (row.mockSeedForm.srih_verified === false) lists.unverified.push({ caseId, reasons: ["unverified"] });
      }
      const state = stewardState(row);
      if (state !== "named" && state !== "not-stewarded") lists["no-steward"].push({ caseId, reasons: [NO_STEWARD_REASON[state]] });
    }
    // In the "all" view an internal person who is Moved or Left is also stale (data-model section 4).
    if (view === "all") {
      for (const row of setRows("contacts").filter((person) => isInternal(person) && live(person) && mayOpen(user, person))) {
        const status = String(row.mockSeedForm.srih_personstatus);
        if (status === "moved" || status === "left") lists.stale.push({ caseId: caseOf(row), reasons: [status] });
      }
    }
    for (const id of LIST_IDS) lists[id].sort(byCase);
    const complete = visible.filter((row) => completeness(TYPE_OF_SET[entitySetOf(row)]).every((field) => filled(row.mockSeedForm[FIELD_COLUMNS[TYPE_OF_SET[entitySetOf(row)]][field]])));
    const dated = visible.filter((row) => TYPE_OF_SET[entitySetOf(row)] !== "issue");
    const people = visible.filter((row) => ["contacts", "accounts"].includes(entitySetOf(row)));
    return {
      lists,
      measures: {
        completeness: measure(complete.length, visible.length),
        currency: measure(dated.filter((row) => reviewState(row) !== "overdue").length, dated.length),
        stewardCoverage: measure(visible.filter((row) => stewardState(row) === "named").length, visible.length),
        unverified: measure(people.filter((row) => row.mockSeedForm.srih_verified === false).length, people.length),
      },
    };
  };
  type PageEntry = DataQualityAnswerKey["dataQualityPage"][number];
  const dataQualityPage: DataQualityAnswerKey["dataQualityPage"] = aliases.flatMap((alias): PageEntry[] => {
    if (!userOf(alias).roles.some((role) => PAGE_ROLES.includes(role))) {
      return [{ user: alias, view: "none", refused: true, lists: emptyLists(), measures: { completeness: zero, currency: zero, stewardCoverage: zero, unverified: zero } }];
    }
    return (["mine", "all"] as const).map((view): PageEntry => ({ user: alias, view, refused: false, ...pageOf(alias, view) }));
  });

  // ---- the flags on a case's record page, for six users
  const flagUsers: UserAlias[] = ["networkSteward", "retailSteward", "leadA", "leadB", "engager", "retailProbe"];
  const flagged = inputs.cases.filter((one) => ["person", "organisation", "issue", "position"].includes(one.recordType));
  const recordFlags: DataQualityAnswerKey["recordFlags"] = flagged.flatMap((one) => flagUsers.map((alias) => {
    const row = byId.get(one.recordId);
    const user = userOf(alias);
    if (row === undefined || !mayOpen(user, row)) return { caseId: one.caseId, user: alias, visible: false, stewardState: "not-stewarded" as const, reviewState: "none" as const, staleReasons: [] };
    const reasons = ["contacts", "accounts"].includes(entitySetOf(row)) && !isInternal(row) ? staleReasons(user, row) : [];
    return { caseId: one.caseId, user: alias, visible: true, stewardState: stewardState(row), reviewState: reviewState(row), staleReasons: reasons };
  }));

  // ---- the digest of each user (data-model section 8)
  const assignments = setRows("srih_relationshipassignments").map((row) => row.mockSeedForm);
  const currentAssignment = (form: Form, userId: string, stakeholderId: string) => form._srih_internaluser_value === userId && form._srih_stakeholder_value === stakeholderId
    && form.statecode === 0 && (form.srih_end === undefined || String(form.srih_end).slice(0, 10) > anchorT) && ["primary-owner", "secondary"].includes(String(form.srih_assignmenttype));
  const choiceOf = (alias: UserAlias) => setRows("srih_digestchoices").find((row) => row.mockSeedForm._srih_user_value === plan.users[alias])?.mockSeedForm;
  const digestMoment = (alias: UserAlias) => digestTimeOf(anchorT, String(choiceOf(alias)?.srih_day ?? defaultDay.day), defaultDay.time);
  const inWindow = (value: unknown, end: number) => value !== undefined && Date.parse(String(value)) >= end - 7 * DAY && Date.parse(String(value)) <= end;
  const roleOf = (id: string): { name: string; retired: boolean } => {
    const role = byId.get(id);
    return { name: String(role?.mockSeedForm.srih_name ?? id), retired: role?.mockSeedForm.srih_active === false || id === RETIRED_ROLE_ID };
  };
  const digestCases = inputs.cases.filter((one) => one.caseId.startsWith("DQ-DIGEST-"));

  const digestOf = (alias: UserAlias) => {
    const user = userOf(alias);
    if (!user.roles.some((role) => BUSINESS_ROLES.includes(role))) return { user: alias, refused: true, empty: true, whatChanged: [], whatIsOverdue: [], whatIsNext: [], absentEverywhere: [] };
    const end = digestMoment(alias);
    const digestDate = canberraParts(end).date;
    const mine = stakeholders.filter((row) => mayOpen(user, row) && (row.mockSeedForm._srih_steward_value === user.hubUserId
      || assignments.some((form) => currentAssignment(form, user.hubUserId, idOf(row)))));
    const mineIds = new Set(mine.map(idOf));
    const whatChanged: Array<{ caseId: string; kind: "confirmed" | "changed" | "recertified" }> = [];
    for (const row of mine) {
      if (inWindow(row.mockSeedForm.srih_lastrecertifiedon, end)) whatChanged.push({ caseId: caseOf(row, "digest"), kind: "recertified" });
      else if (inWindow(row.mockSeedForm.modifiedon, end)) whatChanged.push({ caseId: caseOf(row, "digest"), kind: "changed" });
    }
    const personIdsOf = (meeting: WorldRow) => setRows("srih_links").filter((link) => link.mockSeedForm._srih_artefact_value === idOf(meeting) && mayOpen(user, link))
      .map((link) => String(link.mockSeedForm._srih_person_value));
    const confirmedMeetings = setRows("srih_interactions").filter((meeting) => live(meeting) && mayOpen(user, meeting) && inWindow(meeting.mockSeedForm.srih_confirmedon, end));
    for (const meeting of confirmedMeetings) {
      const reaches = personIdsOf(meeting).some((personId) => mineIds.has(personId) || mineIds.has(String(byId.get(personId)?.mockSeedForm._parentcustomerid_value)));
      if (reaches) whatChanged.push({ caseId: caseOf(meeting, "digest"), kind: "confirmed" });
    }
    const reviewRows = stewarded.filter((row) => TYPE_OF_SET[entitySetOf(row)] !== "issue" && !isInternal(row) && mayOpen(user, row));
    const stewardedByUser = (row: WorldRow) => row.mockSeedForm._srih_steward_value === user.hubUserId;
    const ownsPosition = (row: WorldRow) => entitySetOf(row) === "srih_positions" && row.mockSeedForm._srih_responsibleperson_value === user.hubUserId;
    const whatIsOverdue = reviewRows.filter((row) => (stewardedByUser(row) || ownsPosition(row)) && (reviewDateOf(row) ?? "9999") < digestDate).map((row) => caseOf(row, "digest"));
    const soonEnd = addDays(digestDate, REVIEW_SOON_DAYS);
    const whatIsNext = reviewRows.filter((row) => stewardedByUser(row) && (reviewDateOf(row) ?? "") >= digestDate && (reviewDateOf(row) ?? "") <= soonEnd).map((row) => caseOf(row, "digest"));

    let newInteractionsByRole: Array<{ roleName: string; retired: boolean; interactions: string[] }> | undefined;
    if (user.roles.includes("se_lead")) {
      const groups = new Map<string, { retired: boolean; interactions: Set<string> }>();
      for (const meeting of confirmedMeetings) {
        const reachable = setRows("srih_links").filter((link) => link.mockSeedForm._srih_artefact_value === idOf(meeting) && mayOpen(user, link)).filter((link) => {
          const target = byId.get(String(link.mockSeedForm._srih_person_value));
          return target !== undefined && mayOpen(user, target) && user.scopes.includes(target.scope as "network" | "retail-facing");
        });
        for (const link of reachable) {
          const role = roleOf(String(link.mockSeedForm._srih_role_value));
          const group = groups.get(role.name) ?? { retired: role.retired, interactions: new Set<string>() };
          group.interactions.add(caseOf(meeting, "digest"));
          groups.set(role.name, group);
        }
      }
      newInteractionsByRole = [...groups.entries()].sort(([first], [second]) => first.localeCompare(second))
        .map(([roleName, group]) => ({ roleName, retired: group.retired, interactions: [...group.interactions].sort() }));
    }
    const absentEverywhere = digestCases.filter((one) => {
      const row = byId.get(one.recordId);
      return row === undefined || !mayOpen(user, row) || !live(row);
    }).map((one) => one.caseId).sort();
    const sorted = uniqueSorted(whatChanged.map((item) => `${item.kind}|${item.caseId}`)).map((text) => ({ kind: text.split("|")[0] as "confirmed" | "changed" | "recertified", caseId: text.split("|")[1] }));
    const empty = sorted.length === 0 && whatIsOverdue.length === 0 && whatIsNext.length === 0 && (newInteractionsByRole ?? []).length === 0;
    return {
      user: alias, refused: false, empty, whatChanged: sorted.sort(byCase), whatIsOverdue: uniqueSorted(whatIsOverdue), whatIsNext: uniqueSorted(whatIsNext),
      ...(newInteractionsByRole === undefined ? {} : { newInteractionsByRole }), absentEverywhere,
    };
  };
  const digests = aliases.map(digestOf);

  const notices = aliases.map((alias) => {
    const requested = userOf(alias).roles.some((role) => BUSINESS_ROLES.includes(role));
    const choice = choiceOf(alias);
    return {
      user: alias, requested, channel: requested ? ((choice?.srih_channel as "teams" | "email" | undefined) ?? defaultChannel) : null,
      digestDay: requested ? String(choice?.srih_day ?? defaultDay.day) : null,
    };
  });

  const directoryChanges: DataQualityAnswerKey["directoryChanges"] = [
    { caseId: "DQ-DIR-LEAVER", event: "left", expectedStatus: "left", handoverParts: [...inputs.leaverParts] },
    { caseId: "DQ-DIR-MOVER", event: "moved", expectedStatus: "moved", handoverParts: [] },
    { caseId: "DQ-DIR-REJOINER", event: "active", expectedStatus: "active", handoverParts: [] },
  ];

  // ---- FR-025 counts: two scopes alone, internal people excluded, no viewer (the lead who opens everything reads contact)
  // DEC-F031-PACK-01 (ruling A): the counts are taken over F-031's own records (PACK-DQ-*) only.
  const counted = stewarded.filter((row) => TWO_SCOPES.includes(row.scope) && row.itemId.startsWith("PACK-DQ-"));
  const countedPeople = counted.filter((row) => ["contacts", "accounts"].includes(entitySetOf(row)));
  const dateOf = (row: WorldRow) => reviewDateOf(row) ?? "";
  const networkSteward = plan.users.networkSteward;
  const currentPrimary = new Set(assignments.filter((form) => form.srih_assignmenttype === "primary-owner" && form.statecode === 0 && (form.srih_end === undefined || String(form.srih_end).slice(0, 10) > anchorT)).map((form) => String(form._srih_stakeholder_value)));
  const lead = userOf("leadA");
  const externalPeople = countedPeople.filter((row) => entitySetOf(row) === "contacts");
  const counts: DataQualityAnswerKey["counts"] = {
    noSteward: counted.filter((row) => stewardState(row) === "none").length,
    stewardIneligible: counted.filter((row) => !["none", "named", "not-stewarded"].includes(stewardState(row))).length,
    reviewOverdue: countedPeople.filter((row) => reviewState(row) === "overdue" && row.mockSeedForm._srih_steward_value === networkSteward).length,
    positionOverdue: counted.filter((row) => entitySetOf(row) === "srih_positions" && reviewState(row) === "overdue").length,
    dueToday: counted.filter((row) => reviewState(row) === "due-today").length,
    reviewSoon: counted.filter((row) => dateOf(row) > anchorT && dateOf(row) <= addDays(anchorT, REVIEW_SOON_DAYS)).length,
    unverified: countedPeople.filter((row) => row.mockSeedForm.srih_verified === false).length,
    noPrimaryOwner: countedPeople.filter((row) => !currentPrimary.has(idOf(row))).length,
    staleNoContact: countedPeople.filter((row) => staleReasons(lead, row).includes("no-contact")).length,
    externalMoved: externalPeople.filter((row) => row.mockSeedForm.srih_personstatus === "moved").length,
    externalLeft: externalPeople.filter((row) => row.mockSeedForm.srih_personstatus === "left").length,
  };

  return {
    marker: MARKER,
    pack: { packVersion: inputs.packVersion, calendarAnchorT: anchorT, digestTimeAtT: new Date(digestTimeOf(anchorT, defaultDay.day, defaultDay.time)).toISOString() },
    users: { ...plan.users },
    cases: [...inputs.cases].sort(byCase),
    dataQualityPage, recordFlags, digests, notices, directoryChanges, counts,
  };
}

// ---------------------------------------------------------------------------------------------
// The key from the generated files, for a test (and the re-based check): every date and the anchor moved by `shiftDays`

const ISO_DATE = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d+)?Z)?$/;
function shifted(value: unknown, days: number): unknown {
  if (typeof value === "string" && ISO_DATE.test(value)) {
    const moved = new Date(Date.parse(value.length === 10 ? `${value}T00:00:00Z` : value) + days * DAY).toISOString();
    return value.length === 10 ? moved.slice(0, 10) : moved;
  }
  return value;
}

export function dataQualityKeyInputsFromFiles(shiftDays = 0): DataQualityKeyInputs {
  const read = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;
  const seed = read<{ packVersion: string; records: WorldRow[] }>("data/synthetic/seeds/sys-006.json");
  const identity = read<{ records: Array<{ mockSeedForm: { id?: string; accountEnabled?: boolean } }> }>("data/synthetic/seeds/sys-001.json");
  const layout = read<{ cases: DataQualityCase[]; leaverParts: string[] }>("data/synthetic/generated/data-quality-layout.json");
  const rows = seed.records.filter((row) => !row.itemId.startsWith("FAULT-")).map((row): WorldRow => ({
    ...row, mockSeedForm: Object.fromEntries(Object.entries(row.mockSeedForm).map(([column, value]) => [column, shifted(value, shiftDays)])),
  }));
  return {
    packVersion: seed.packVersion, anchorT: shifted("2026-12-01", shiftDays) as string, users: read<{ seededHubUsers: SeededHubUserEntry[] }>("data/synthetic/generated/seeded-hub-users.json").seededHubUsers,
    plan: loadDataQualityPlan(), rows,
    accountEnabled: new Map(identity.records.flatMap((record) => (record.mockSeedForm.id ? [[record.mockSeedForm.id, record.mockSeedForm.accountEnabled !== false] as [string, boolean]] : []))),
    cases: layout.cases, leaverParts: layout.leaverParts,
  };
}
