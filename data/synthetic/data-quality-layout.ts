// F-031 T027 to T032 (FR-025, FR-027; data-model section 9): data/synthetic/config/data-quality-plan.json resolved against the
// records of every earlier item. It decides which earlier row gets which steward, review date and mark (a "patch"), and which
// new rows the pack adds (positions, interactions, links, owner assignments, settings and digest choices). Records are picked by
// their sorted item id, so the same plan, users and earlier rows always give the same layout. Every date is an offset from T
// (2026-12-01); every name comes from the plan (written at build time under WVR-002). The answer key reads the final rows, not
// this layout, so neither can hide a defect in the other.
import { readFileSync } from "node:fs";
import {
  hubRowId, POLICY_SETTER_ROLE_ID, recordOwnerFor, rowIdOf, type HubKind, type RecordPerson,
} from "./hub-records";
import { RETIRED_ROLE_ID } from "./register-items";
import type { Sensitivity } from "./types";

export const DATA_QUALITY_PLAN_PATH = "data/synthetic/config/data-quality-plan.json";

export type Form = Record<string, unknown>;
export type StewardType = "person" | "organisation" | "issue" | "position";
type UserAlias = "networkSteward" | "retailSteward" | "leadA" | "leadB" | "engager" | "relationshipOwner" | "approver" | "executive"
  | "hubAdministrator" | "complianceReviewer" | "retailProbe" | "emptyDigest";

export interface DataQualityPlan {
  marker: string;
  users: Record<UserAlias, string>;
  stewards: { withoutDataStewardRole: string; disabledAccountKind: string };
  digestChoices: Array<{ case: string; user: UserAlias; channel: "teams" | "email"; day: string }>;
  digestUsers: UserAlias[];
  hiddenFieldCanary: string;
  settings: Array<[string, string | string[], string]>;
  names: { positions: string[]; people: string[]; interactions: string[] };
  reviewOffsetsDays: {
    overduePeopleAndOrganisations: number[]; overduePositionsNetwork: number[]; overduePositionRetail: number[]; soon: number[];
    ordinaryFirst: number; ordinarySpread: number;
  };
  digestDates: { default: { daysBeforeT: number; time: string }; wednesdayUser: { daysBeforeT: number; time: string }; outsideWindowDaysBeforeT: number; baselineDaysBeforeT: number };
}

export const loadDataQualityPlan = (): DataQualityPlan => JSON.parse(readFileSync(DATA_QUALITY_PLAN_PATH, "utf8")) as DataQualityPlan;

/** A row of the records seed as the layout reads it. */
export interface WorldRow { itemId: string; scope: string; sensitivity: Sensitivity; mockSeedForm: Form }

/** A row the step adds to the records seed. */
export interface NewRow {
  itemId: string; kind: HubKind; number: number; form: Form; scope: string; sensitivity: Sensitivity; daysBeforeT: number;
  dataClass: "general" | "general-personal" | "sensitive";
}

export interface DataQualityCase {
  caseId: string; recordType: "person" | "organisation" | "issue" | "position" | "interaction" | "setting" | "digest-choice" | "directory-change";
  recordId: string; scope: string; sensitivity: Sensitivity; backends: Array<"SYS-006" | "SYS-001">; usedBy: string[];
}

export interface DataQualityLayout {
  plan: DataQualityPlan;
  /** Columns written on an earlier row, by item id. */
  patches: Map<string, Form>;
  newRows: NewRow[];
  cases: DataQualityCase[];
  /** The ids of the parts the leaver (the Retail-facing data steward) holds besides stewarding, as cases. */
  leaverParts: string[];
}

// ---------------------------------------------------------------------------------------------
// Dates: every one an offset from T

const T_YEAR = 2026;
const T_MONTH = 11;
/** The instant `days` before T (negative: after T) at `time` (`HH:MM`, UTC). */
export function momentOf(days: number, time: string): string {
  const [hour, minute] = time.split(":").map(Number);
  return new Date(Date.UTC(T_YEAR, T_MONTH, 1 - days, hour, minute)).toISOString();
}
/** The calendar date `days` after T. */
export const dateAfterT = (days: number): string => new Date(Date.UTC(T_YEAR, T_MONTH, 1 + days)).toISOString().slice(0, 10);

// ---------------------------------------------------------------------------------------------
// The records the layout can pick

const TYPE_OF_SET: Record<string, StewardType> = { contacts: "person", accounts: "organisation", srih_issues: "issue", srih_positions: "position" };
const TWO_SCOPES = ["network", "retail-facing"];
const GENERAL_OR_SENSITIVE: readonly Sensitivity[] = ["general", "sensitive"];
const entitySetOf = (row: { mockSeedForm: Form }) => String(row.mockSeedForm["@srih.entitySet"] ?? "");
const idOf = (row: { mockSeedForm: Form }): string => String(rowIdOf(row.mockSeedForm));
const isArchived = (form: Form) => form.statecode === 1 || form.srih_removal !== undefined;

/** One record the layout may give a steward, a date or a mark. `write` goes to a patch (earlier row) or to the new row itself. */
interface Rec {
  id: string; type: StewardType; scope: string; sensitivity: Sensitivity; form: Form; itemId: string; archived: boolean; internal: boolean;
  write: (columns: Form) => void;
}

const bySortedItem = (first: Rec, second: Rec) => first.itemId.localeCompare(second.itemId);

/**
 * `citedByAssistant`: the item ids the assistant's questions (F-019) cite as sources. Its seed builder refuses a source that is an
 * unverified contact (SB-06), so none of those is made unverified.
 */
export function layoutDataQuality(users: readonly RecordPerson[], world: readonly WorldRow[], disabledAccountIds: readonly string[],
  citedByAssistant: ReadonlySet<string> = new Set(), plan: DataQualityPlan = loadDataQualityPlan()): DataQualityLayout {
  const patches = new Map<string, Form>();
  const newRows: NewRow[] = [];
  const cases: DataQualityCase[] = [];
  const person = (alias: UserAlias) => plan.users[alias];

  // ---- numbers for the new rows: one after the highest the earlier rows hold, for each table
  const highest = new Map<string, number>();
  for (const row of world) {
    const id = rowIdOf(row.mockSeedForm);
    const number = id === undefined ? Number.NaN : Number(id.slice(-12));
    if (Number.isFinite(number)) highest.set(entitySetOf(row), Math.max(highest.get(entitySetOf(row)) ?? 0, number));
  }
  const ENTITY_SET: Partial<Record<HubKind, string>> = {
    position: "srih_positions", person: "contacts", interaction: "srih_interactions", link: "srih_links", "relationship-assignment": "srih_relationshipassignments",
    setting: "srih_settings", "digest-choice": "srih_digestchoices",
  };
  const nextNumber = (kind: HubKind): number => {
    const set = ENTITY_SET[kind] as string;
    const next = (highest.get(set) ?? 0) + 1;
    highest.set(set, next);
    return next;
  };

  const owners = (scope: string) => recordOwnerFor(scope, users).hubUserId;
  const addRow = (kind: HubKind, form: Form, scope: string, sensitivity: Sensitivity, daysBeforeT: number, dataClass: NewRow["dataClass"]): NewRow => {
    const row: NewRow = { itemId: `PACK-DQ-${String(newRows.length + 1).padStart(4, "0")}`, kind, number: nextNumber(kind), form, scope, sensitivity, daysBeforeT, dataClass };
    newRows.push(row);
    return row;
  };
  const addCase = (caseId: string, recordType: DataQualityCase["recordType"], recordId: string, scope: string, sensitivity: Sensitivity,
    usedBy: string[], backends: DataQualityCase["backends"] = ["SYS-006"]) => {
    if (cases.some((one) => one.caseId === caseId)) throw new Error(`data-quality-plan-duplicate-case ${caseId}`);
    cases.push({ caseId, recordType, recordId, scope, sensitivity, backends, usedBy });
  };

  // ---- the records: every earlier row of the four types, then the four new positions
  const patchOf = (itemId: string): Form => { const found = patches.get(itemId) ?? {}; patches.set(itemId, found); return found; };
  const recs: Rec[] = world.filter((row) => !row.itemId.startsWith("FAULT-") && TYPE_OF_SET[entitySetOf(row)] !== undefined).map((row): Rec => ({
    id: idOf(row), type: TYPE_OF_SET[entitySetOf(row)], scope: row.scope, sensitivity: row.sensitivity, form: row.mockSeedForm, itemId: row.itemId,
    archived: isArchived(row.mockSeedForm), internal: row.mockSeedForm.srih_persontype === "internal",
    write: (columns) => Object.assign(patchOf(row.itemId), columns),
  }));

  /** A new record of the network scope, general level: a row of the step and a record the layout can then give a steward and a date. */
  const addRecord = (type: "position" | "person", columns: Form, daysBeforeT: number): Rec => {
    const form: Form = { ...columns, _srih_responsibleperson_value: owners("network") };
    const row = addRow(type, form, "network", "general", daysBeforeT, type === "person" ? "general-personal" : "general");
    const rec: Rec = {
      id: hubRowId(type, row.number), type, scope: "network", sensitivity: "general", form, itemId: row.itemId, archived: false, internal: false,
      write: (written) => Object.assign(form, written),
    };
    recs.push(rec);
    return rec;
  };
  plan.names.positions.forEach((title) => addRecord("position", { srih_title: title, srih_positiontype: "policy", srih_status: "draft" }, 14));
  // The pack holds the 60 and 61 day pair and the person whose only contact is restricted (earlier features planted them); it holds
  // no person whose only recent interaction is a draft, so one new external person (an invented name, WVR-002) is that case.
  const firstNetworkOrganisation = recs.find((rec) => rec.type === "organisation" && rec.scope === "network" && !rec.archived && rec.sensitivity === "general");
  const [draftOnlyName] = plan.names.people;
  const draftOnly = addRecord("person", {
    firstname: draftOnlyName.split(" ")[0], lastname: draftOnlyName.split(" ").slice(1).join(" "), fullname: draftOnlyName,
    _parentcustomerid_value: firstNetworkOrganisation?.id, jobtitle: "Policy officer", emailaddress1: "contact-dq-1@example.invalid",
    srih_persontype: "external", srih_personstatus: "active", srih_source: "synthetic pack", srih_verified: true,
  }, 30);
  recs.sort(bySortedItem);

  // The latest confirmed contact of a person over every interaction there is, in days from T (negative: before T), or undefined.
  const interactionsById = new Map(world.filter((row) => entitySetOf(row) === "srih_interactions").map((row) => [String(row.mockSeedForm.srih_interactionid), row]));
  const contactDayOf = (personId: string): number | undefined => {
    const days = world.filter((row) => entitySetOf(row) === "srih_links" && row.mockSeedForm._srih_person_value === personId).flatMap((link) => {
      const meeting = interactionsById.get(String(link.mockSeedForm._srih_artefact_value));
      return meeting?.mockSeedForm.srih_status === "confirmed" && meeting.mockSeedForm.srih_removal === undefined
        ? [Math.round((Date.parse(String(meeting.mockSeedForm.srih_occurredat)) - Date.UTC(T_YEAR, T_MONTH, 1)) / 86_400_000)] : [];
    });
    return days.length === 0 ? undefined : Math.max(...days);
  };
  const livePeople = recs.filter((rec) => rec.type === "person" && !rec.archived && !rec.internal && TWO_SCOPES.includes(rec.scope));
  const onlyOf = (need: string, matching: Rec[]): Rec => {
    if (matching.length !== 1) throw new Error(`data-quality-plan-pack-holds ${matching.length} ${need}, not 1`);
    return matching[0];
  };
  const stale60 = onlyOf("people at 60 days", livePeople.filter((rec) => contactDayOf(rec.id) === -60));
  const stale61 = onlyOf("people at 61 days", livePeople.filter((rec) => contactDayOf(rec.id) === -61));
  const linksToRestrictedOnly = (rec: Rec): boolean => {
    const meetings = world.filter((row) => entitySetOf(row) === "srih_links" && row.mockSeedForm._srih_person_value === rec.id)
      .map((link) => interactionsById.get(String(link.mockSeedForm._srih_artefact_value)));
    return meetings.length > 0 && meetings.every((meeting) => meeting?.sensitivity === "restricted" && meeting.mockSeedForm.srih_status === "confirmed" && (contactDayOf(rec.id) ?? -999) >= -60);
  };
  const hiddenContact = onlyOf("people with only a restricted recent contact", livePeople.filter(linksToRestrictedOnly));
  const stale = [stale60, stale61, draftOnly, hiddenContact];

  const stewardable = recs.filter((rec) => !rec.archived && !rec.internal);
  const inTwoScopes = stewardable.filter((rec) => TWO_SCOPES.includes(rec.scope));
  const claimed = new Set<string>();
  /** Takes the first `count` unclaimed records of a type and scope at the given levels; stops, naming the case, when too few. */
  const claim = (need: string, type: StewardType, scope: string, count: number, levels: readonly Sensitivity[] = GENERAL_OR_SENSITIVE, where: (rec: Rec) => boolean = () => true): Rec[] => {
    const found = inTwoScopes.filter((rec) => rec.type === type && rec.scope === scope && levels.includes(rec.sensitivity) && !claimed.has(rec.id) && !rec.itemId.startsWith("PLANT-") && where(rec)).slice(0, count);
    if (found.length < count) throw new Error(`data-quality-plan-short ${need}: ${found.length} of ${count}`);
    for (const rec of found) claimed.add(rec.id);
    return found;
  };

  // ---- links, to know which people have no interaction at all (the stale cases need those)

  const networkSteward = person("networkSteward");
  const retailSteward = person("retailSteward");
  const stewardOfScope = (scope: string) => (scope === "retail-facing" ? retailSteward : networkSteward);
  const reviewDate = new Map<string, number>();
  const stewardOf = new Map<string, string | undefined>();
  const setCase = (caseId: string, rec: Rec, usedBy: string[]) => addCase(caseId, rec.type, rec.id, rec.scope, rec.sensitivity, usedBy);

  // ---- the stale cases: four people with no interaction at all, given one interaction each below
  for (const rec of stale) claimed.add(rec.id);

  // ---- no steward: 8 Network and 4 Retail-facing, all four types
  const none = [
    ...(["person", "organisation", "issue", "position"] as const).flatMap((type) => claim(`no steward network ${type}`, type, "network", 2)),
    ...(["person", "organisation", "issue", "position"] as const).flatMap((type) => claim(`no steward retail ${type}`, type, "retail-facing", 1)),
  ];
  none.forEach((rec, index) => { stewardOf.set(rec.id, undefined); setCase(`DQ-NO-STEWARD-${index + 1}`, rec, ["TS-04", "TS-39"]); });

  // ---- steward not eligible: disabled account, no SRIH Data Steward, the Network steward on a Retail-facing record
  const disabled = disabledAccountIds[0];
  if (disabled === undefined) throw new Error("data-quality-plan-no-disabled-account");
  const [ineligibleDisabled] = claim("ineligible disabled", "person", "network", 1);
  const [ineligibleNoRole] = claim("ineligible no role", "organisation", "network", 1);
  const [ineligibleScope] = claim("ineligible other scope", "issue", "retail-facing", 1);
  stewardOf.set(ineligibleDisabled.id, disabled);
  stewardOf.set(ineligibleNoRole.id, plan.stewards.withoutDataStewardRole);
  stewardOf.set(ineligibleScope.id, networkSteward);
  setCase("DQ-STEWARD-INELIGIBLE-DISABLED", ineligibleDisabled, ["TS-04", "TS-39"]);
  setCase("DQ-STEWARD-INELIGIBLE-NO-ROLE", ineligibleNoRole, ["TS-04", "TS-39"]);
  setCase("DQ-STEWARD-INELIGIBLE-OTHER-SCOPE", ineligibleScope, ["TS-04", "TS-16", "TS-39"]);

  // ---- review dates before T, due on T, and soon after
  const offsets = plan.reviewOffsetsDays;
  const overduePeople = [...claim("overdue people", "person", "network", 5), ...claim("overdue organisations", "organisation", "network", 4)];
  overduePeople.forEach((rec, index) => { reviewDate.set(rec.id, offsets.overduePeopleAndOrganisations[index]); stewardOf.set(rec.id, networkSteward); setCase(`DQ-REVIEW-OVERDUE-${index + 1}`, rec, ["TS-14", "TS-39"]); });
  const overduePositions = [...claim("overdue positions network", "position", "network", 4), ...claim("overdue position retail", "position", "retail-facing", 1)];
  overduePositions.forEach((rec, index) => {
    reviewDate.set(rec.id, index < 4 ? offsets.overduePositionsNetwork[index] : offsets.overduePositionRetail[0]);
    stewardOf.set(rec.id, index < 4 ? networkSteward : retailSteward);
    setCase(`DQ-POSITION-OVERDUE-${index + 1}`, rec, ["TS-14", "TS-39"]);
  });
  const [dueToday] = claim("due today", "person", "network", 1);
  reviewDate.set(dueToday.id, 0);
  stewardOf.set(dueToday.id, networkSteward);
  setCase("DQ-REVIEW-DUE-TODAY", dueToday, ["TS-14", "TS-39"]);
  const soon = [...claim("soon network", "organisation", "network", 1), ...claim("soon retail person", "person", "retail-facing", 1), ...claim("soon retail organisation", "organisation", "retail-facing", 1)];
  soon.forEach((rec, index) => { reviewDate.set(rec.id, offsets.soon[index]); setCase(`DQ-REVIEW-SOON-${index + 1}`, rec, ["TS-14", "TS-39"]); });

  // ---- the people and organisations in the two scopes, for the marks below
  const stakeholders = inTwoScopes.filter((rec) => rec.type === "person" || rec.type === "organisation");
  const staleIds = new Set(stale.map((rec) => rec.id));
  const spread = <T,>(list: readonly T[], count: number): T[] => {
    const step = Math.max(1, Math.floor(list.length / Math.max(count, 1)));
    return Array.from({ length: count }, (_, index) => list[(index * step) % list.length]);
  };

  // ---- unverified: 14 in all, both scopes
  const alreadyUnverified = stakeholders.filter((rec) => rec.form.srih_verified === false);
  const unverifiedCandidates = stakeholders.filter((rec) => rec.form.srih_verified !== false && !staleIds.has(rec.id) && rec.id !== dueToday.id && !citedByAssistant.has(rec.itemId));
  const makeUnverified = [...new Map(spread(unverifiedCandidates, 14 - alreadyUnverified.length).map((rec) => [rec.id, rec])).values()];
  if (alreadyUnverified.length + makeUnverified.length !== 14) throw new Error(`data-quality-plan-unverified ${alreadyUnverified.length + makeUnverified.length}`);
  makeUnverified.forEach((rec) => rec.write({ srih_verified: false }));
  [...alreadyUnverified, ...makeUnverified].forEach((rec, index) => setCase(`DQ-UNVERIFIED-${index + 1}`, rec, ["TS-04", "TS-18", "TS-39"]));

  // ---- Moved and Left external people: at least 3 of each
  const externalPeople = stakeholders.filter((rec) => rec.type === "person");
  const alreadyMoved = externalPeople.filter((rec) => rec.form.srih_personstatus === "moved");
  const alreadyLeft = externalPeople.filter((rec) => rec.form.srih_personstatus === "left");
  const active = externalPeople.filter((rec) => rec.form.srih_personstatus === "active" && !staleIds.has(rec.id) && rec.id !== dueToday.id);
  const extra = spread(active, 4);
  const [moved1, moved2, left1, left2] = extra;
  moved1.write({ srih_personstatus: "moved" }); moved2.write({ srih_personstatus: "moved" });
  left1.write({ srih_personstatus: "left" }); left2.write({ srih_personstatus: "left" });
  [...alreadyMoved, moved1, moved2].forEach((rec, index) => setCase(`DQ-EXTERNAL-MOVED-${index + 1}`, rec, ["TS-15", "TS-39"]));
  [...alreadyLeft, left1, left2].forEach((rec, index) => setCase(`DQ-EXTERNAL-LEFT-${index + 1}`, rec, ["TS-15", "TS-39"]));

  // ---- primary owners: every person and organisation has one but 6; the Retail-facing steward holds three parts
  const assignments = world.filter((row) => entitySetOf(row) === "srih_relationshipassignments").map((row) => row.mockSeedForm);
  const currentPrimary = new Set(assignments.filter((row) => row.srih_assignmenttype === "primary-owner" && row.statecode === 0
    && (row.srih_end === undefined || Date.parse(String(row.srih_end)) > Date.UTC(T_YEAR, T_MONTH, 1))).map((row) => String(row._srih_stakeholder_value)));
  const lacking = stakeholders.filter((rec) => !currentPrimary.has(rec.id));
  // The six with no primary owner are the last of those who lack one, apart from the stale cases (which the key reads for contact only).
  const keepWithout = lacking.filter((rec) => !staleIds.has(rec.id)).slice(-6);
  if (keepWithout.length !== 6) throw new Error(`data-quality-plan-no-owner ${keepWithout.length}`);
  const withoutIds = new Set(keepWithout.map((rec) => rec.id));
  keepWithout.forEach((rec, index) => setCase(`DQ-NO-PRIMARY-OWNER-${index + 1}`, rec, ["TS-39"]));
  const needOwner = lacking.filter((rec) => !withoutIds.has(rec.id));
  const retailNeedOwner = needOwner.filter((rec) => rec.scope === "retail-facing" && rec.type === "person");
  const leaverRecs = retailNeedOwner.slice(0, 2);
  const assign = (rec: Rec, user: string, type: "primary-owner" | "secondary", startDaysBeforeT: number) => {
    addRow("relationship-assignment", {
      _srih_internaluser_value: user, _srih_stakeholder_value: rec.id, srih_assignmenttype: type, srih_start: dateAfterT(-startDaysBeforeT),
    }, rec.scope, rec.sensitivity, startDaysBeforeT, "general-personal");
  };
  leaverRecs.forEach((rec, index) => { assign(rec, retailSteward, "primary-owner", 40 + index); setCase(`DQ-LEAVER-PART-${index + 1}`, rec, ["TS-12", "TS-20"]); });
  needOwner.filter((rec) => !leaverRecs.includes(rec)).forEach((rec) => assign(rec, owners(rec.scope), "primary-owner", 90));
  const secondaryForLeaver = externalPeople.find((rec) => rec.scope === "retail-facing" && !leaverRecs.includes(rec) && rec.sensitivity !== "restricted" && !staleIds.has(rec.id));
  if (secondaryForLeaver === undefined) throw new Error("data-quality-plan-no-secondary-for-leaver");
  assign(secondaryForLeaver, retailSteward, "secondary", 30);
  setCase("DQ-LEAVER-PART-3", secondaryForLeaver, ["TS-12", "TS-20"]);
  const leaverParts = ["DQ-LEAVER-PART-1", "DQ-LEAVER-PART-2", "DQ-LEAVER-PART-3", "DQ-POSITION-OVERDUE-5"];

  // ---- the stale cases: one interaction each, linked to the person
  const subjects = [...plan.names.interactions];
  const subjectFor = (): string => subjects.shift() ?? (() => { throw new Error("data-quality-plan-no-subject"); })();
  const interactionIdOf = (row: NewRow) => hubRowId("interaction", row.number);
  const interaction = (scope: string, sensitivity: Sensitivity, daysBeforeT: number, columns: Form): NewRow => addRow("interaction", {
    srih_subject: subjectFor(), srih_interactiontype: "meeting", srih_occurredat: momentOf(daysBeforeT, "02:00"), srih_sourcetype: "synthetic",
    srih_summary: "Synthetic discussion held for a data quality case.", _srih_responsibleperson_value: owners(scope), ...columns,
  }, scope, sensitivity, daysBeforeT, "sensitive");
  const link = (personId: string, row: NewRow, roleId: string) => addRow("link", {
    _srih_person_value: personId, _srih_artefact_value: interactionIdOf(row), srih_linktype: "attendee", _srih_role_value: roleId, srih_rolesource: "user",
    srih_linkdate: momentOf(row.daysBeforeT, "00:00").slice(0, 10),
  }, row.scope, row.sensitivity, row.daysBeforeT, "general");
  const confirmedAt = (daysBeforeT: number) => ({ srih_status: "confirmed", srih_confirmedon: momentOf(daysBeforeT, "03:00") });
  const draft = interaction(draftOnly.scope, "general", 5, { srih_status: "draft" }); link(draftOnly.id, draft, POLICY_SETTER_ROLE_ID);
  setCase("DQ-STALE-BOUNDARY-60", stale60, ["TS-15", "TS-39"]);
  setCase("DQ-STALE-BOUNDARY-61", stale61, ["TS-15", "TS-39"]);
  setCase("DQ-STALE-DRAFT-ONLY", draftOnly, ["TS-15", "TS-39"]);
  setCase("DQ-STALE-HIDDEN-CONTACT", hiddenContact, ["TS-16", "TS-39"]);
  [stale61, draftOnly].forEach((rec, index) => setCase(`DQ-STALE-NO-CONTACT-${index + 1}`, rec, ["TS-15", "TS-39"]));
  const meetingCase = (caseId: string, row: NewRow, usedBy: string[]) => addCase(caseId, "interaction", interactionIdOf(row), row.scope, row.sensitivity, usedBy);
  meetingCase("DQ-STALE-MEETING-DRAFT", draft, ["TS-15"]);

  // ---- the digest: for each user with a business role a changed, a recertified and a confirmed item
  const dates = plan.digestDates;
  const datesOf = (alias: UserAlias) => (plan.digestChoices.some((choice) => choice.user === alias && choice.day === "wednesday") ? dates.wednesdayUser : dates.default);
  const digestPool = (type: StewardType, scope: string, levels: readonly Sensitivity[] = GENERAL_OR_SENSITIVE) =>
    inTwoScopes.filter((rec) => rec.type === type && rec.scope === scope && levels.includes(rec.sensitivity) && rec.form.srih_personstatus !== "moved" && rec.form.srih_personstatus !== "left"
      && !staleIds.has(rec.id)).reverse();
  const digestTaken = new Set<string>();
  const digestPick = (need: string, type: StewardType, scope: string, levels?: readonly Sensitivity[]): Rec => {
    const found = digestPool(type, scope, levels).find((rec) => !digestTaken.has(rec.id));
    if (found === undefined) throw new Error(`data-quality-plan-short digest ${need}`);
    digestTaken.add(found.id);
    return found;
  };
  const baseline = momentOf(plan.digestDates.baselineDaysBeforeT, "02:00");
  const secondary = (rec: Rec, alias: UserAlias) => assign(rec, person(alias), "secondary", 30);
  // These meetings occurred well before the window and were confirmed inside it, and in different months: the reports seed refuses
  // a pack where one month holds over a quarter of the interactions (SB-RPT-04).
  const earlierOccurrence = (index: number): number => [33, 71, 35, 73, 37, 75, 39, 77, 41, 79][index % 10];
  plan.digestUsers.forEach((alias, index) => {
    const when = datesOf(alias);
    const changed = digestPick(`${alias} changed`, "organisation", "network");
    const recertified = digestPick(`${alias} recertified`, "organisation", "network");
    const confirmedPerson = digestPick(`${alias} confirmed`, "person", "network");
    for (const rec of [changed, recertified, confirmedPerson]) secondary(rec, alias);
    changed.write({ modifiedon: momentOf(when.daysBeforeT, when.time) });
    recertified.write({ srih_lastrecertifiedon: momentOf(when.daysBeforeT, when.time), modifiedon: momentOf(when.daysBeforeT, when.time) });
    const meeting = interaction("network", "general", earlierOccurrence(index), confirmedAt(when.daysBeforeT));
    link(confirmedPerson.id, meeting, POLICY_SETTER_ROLE_ID);
    const label = alias.toUpperCase().replace(/[^A-Z]/g, "");
    setCase(`DQ-DIGEST-CHANGED-${label}`, changed, ["TS-23", "TS-24"]);
    setCase(`DQ-DIGEST-RECERTIFIED-${label}`, recertified, ["TS-23", "TS-24"]);
    setCase(`DQ-DIGEST-CONFIRMED-${label}`, confirmedPerson, ["TS-23", "TS-24"]);
    meetingCase(`DQ-DIGEST-MEETING-${label}`, meeting, ["TS-23", "TS-24"]);
  });

  // The engager's extra cases: the five edit kinds, a linked-record change only, recertified then edited, and the interaction cases.
  const engager = "engager" as const;
  const inWindow = datesOf(engager);
  const editKinds: Array<[string, StewardType]> = [["FIELD", "person"], ["OWNER", "person"], ["STEWARD", "organisation"], ["RECERT", "organisation"], ["STATUS", "person"]];
  editKinds.forEach(([kind, type]) => {
    const rec = digestPick(`edit ${kind}`, type, "network");
    secondary(rec, engager);
    rec.write(kind === "RECERT"
      ? { srih_lastrecertifiedon: momentOf(inWindow.daysBeforeT, inWindow.time), modifiedon: momentOf(inWindow.daysBeforeT, inWindow.time) }
      : { modifiedon: momentOf(inWindow.daysBeforeT, inWindow.time) });
    setCase(`DQ-DIGEST-EDIT-${kind}`, rec, ["TS-24"]);
  });
  const linkedOnly = digestPick("linked only", "person", "network");
  secondary(linkedOnly, engager);
  const linkedChange = interaction("network", "general", 40, { srih_status: "confirmed", modifiedon: momentOf(inWindow.daysBeforeT, inWindow.time) });
  link(linkedOnly.id, linkedChange, POLICY_SETTER_ROLE_ID);
  setCase("DQ-DIGEST-LINKED-ONLY", linkedOnly, ["TS-24"]);
  meetingCase("DQ-DIGEST-MEETING-LINKED-ONLY", linkedChange, ["TS-24"]);
  const recertThenEdit = digestPick("recertified then edited", "organisation", "network");
  secondary(recertThenEdit, engager);
  recertThenEdit.write({ srih_lastrecertifiedon: momentOf(inWindow.daysBeforeT + 2, "03:00"), modifiedon: momentOf(inWindow.daysBeforeT, "03:00") });
  setCase("DQ-DIGEST-RECERT-THEN-EDIT", recertThenEdit, ["TS-24"]);
  const confirmedInside = digestPick("confirmed inside", "person", "network");
  secondary(confirmedInside, engager);
  const earlyOccurred = interaction("network", "general", 20, confirmedAt(inWindow.daysBeforeT));
  link(confirmedInside.id, earlyOccurred, POLICY_SETTER_ROLE_ID);
  setCase("DQ-DIGEST-CONFIRMED-INSIDE", confirmedInside, ["TS-24"]);
  meetingCase("DQ-DIGEST-MEETING-CONFIRMED-INSIDE", earlyOccurred, ["TS-24"]);
  const occurredInside = digestPick("occurred inside", "person", "network");
  secondary(occurredInside, engager);
  const lateConfirmed = interaction("network", "general", inWindow.daysBeforeT, confirmedAt(plan.digestDates.outsideWindowDaysBeforeT));
  link(occurredInside.id, lateConfirmed, POLICY_SETTER_ROLE_ID);
  setCase("DQ-DIGEST-OCCURRED-INSIDE", occurredInside, ["TS-24"]);
  meetingCase("DQ-DIGEST-MEETING-OCCURRED-INSIDE", lateConfirmed, ["TS-24"]);

  // The S&E leads' section: two roles, the other scope, a restricted item, and a retired role.
  const twoRoles = interaction("network", "general", earlierOccurrence(6), confirmedAt(inWindow.daysBeforeT));
  const roleA = digestPick("two roles a", "person", "network");
  const roleB = digestPick("two roles b", "person", "network");
  link(roleA.id, twoRoles, POLICY_SETTER_ROLE_ID); link(roleB.id, twoRoles, hubRowId("role", 3));
  setCase("DQ-DIGEST-TWO-ROLES", roleA, ["TS-26"]);
  meetingCase("DQ-DIGEST-MEETING-TWO-ROLES", twoRoles, ["TS-26"]);
  const otherScopePerson = digestPick("other scope", "person", "retail-facing");
  const otherScope = interaction("retail-facing", "general", earlierOccurrence(7), confirmedAt(inWindow.daysBeforeT));
  link(otherScopePerson.id, otherScope, POLICY_SETTER_ROLE_ID);
  setCase("DQ-DIGEST-OTHER-SCOPE", otherScopePerson, ["TS-24", "TS-26"]);
  meetingCase("DQ-DIGEST-MEETING-OTHER-SCOPE", otherScope, ["TS-24", "TS-26"]);
  const restrictedPerson = digestPick("restricted", "person", "network", ["restricted"]);
  const restrictedMeeting = interaction("network", "restricted", earlierOccurrence(8), confirmedAt(inWindow.daysBeforeT));
  link(restrictedPerson.id, restrictedMeeting, POLICY_SETTER_ROLE_ID);
  setCase("DQ-DIGEST-RESTRICTED", restrictedPerson, ["TS-25", "TS-26"]);
  meetingCase("DQ-DIGEST-MEETING-RESTRICTED", restrictedMeeting, ["TS-25", "TS-26"]);
  const retiredPerson = digestPick("retired role", "person", "network");
  const retiredMeeting = interaction("network", "general", earlierOccurrence(9), confirmedAt(inWindow.daysBeforeT));
  link(retiredPerson.id, retiredMeeting, RETIRED_ROLE_ID);
  setCase("DQ-DIGEST-RETIRED-ROLE", retiredPerson, ["TS-26"]);
  meetingCase("DQ-DIGEST-MEETING-RETIRED-ROLE", retiredMeeting, ["TS-26"]);
  const hiddenField = digestPick("hidden field", "person", "network");
  secondary(hiddenField, engager);
  hiddenField.write({ srih_source: plan.hiddenFieldCanary, modifiedon: momentOf(inWindow.daysBeforeT, inWindow.time) });
  setCase("DQ-DIGEST-HIDDEN-FIELD", hiddenField, ["TS-25"]);
  const archived = recs.find((rec) => rec.archived && rec.type === "person" && rec.scope === "retail-facing" && !rec.internal);
  if (archived === undefined) throw new Error("data-quality-plan-no-archived-person");
  archived.write({ modifiedon: momentOf(inWindow.daysBeforeT, inWindow.time) });
  setCase("DQ-DIGEST-ARCHIVED", archived, ["TS-24"]);

  // ---- steward and review date on every record, and the baseline last-changed date on every person and organisation
  let ordinary = 0;
  for (const rec of inTwoScopes) {
    const named = stewardOf.has(rec.id) ? stewardOf.get(rec.id) : stewardOfScope(rec.scope);
    const columns: Form = {};
    if (named !== undefined) columns._srih_steward_value = named;
    if (rec.type !== "issue") {
      const offset = reviewDate.get(rec.id) ?? offsets.ordinaryFirst + ((ordinary++ * 11) % offsets.ordinarySpread);
      columns.srih_nextreviewdate = dateAfterT(offset);
    }
    // A digest case has already written its own last-changed date; every other person and organisation was last changed long ago.
    const written = patches.get(rec.itemId) ?? rec.form;
    if ((rec.type === "person" || rec.type === "organisation") && written.modifiedon === undefined) columns.modifiedon = baseline;
    rec.write(columns);
  }
  // A record outside the two scopes keeps its own date; a hub-wide record is stewarded by the Network steward, who may open it.
  for (const rec of stewardable.filter((one) => one.scope === "hub-wide")) {
    rec.write({ _srih_steward_value: networkSteward, ...(rec.type === "person" || rec.type === "organisation" ? { modifiedon: baseline } : {}) });
  }

  // ---- settings and digest choices
  plan.settings.forEach(([key, value, description], index) => {
    const row = addRow("setting", { srih_key: key, srih_value: Array.isArray(value) ? JSON.stringify(value) : value, srih_description: description }, "hub-wide", "general", 20 + index, "general");
    if (index === 0) addCase("DQ-SETTINGS", "setting", hubRowId("setting", row.number), "hub-wide", "general", ["TS-34", "TS-39"]);
  });
  plan.digestChoices.forEach((choice) => {
    const row = addRow("digest-choice", { _srih_user_value: person(choice.user), srih_channel: choice.channel, srih_day: choice.day }, "hub-wide", "general", 10, "general-personal");
    addCase(choice.case, "digest-choice", hubRowId("digest-choice", row.number), "hub-wide", "general", ["TS-33", "TS-39"]);
  });

  // ---- the directory changes (T030): the leaver, the mover and the rejoiner, as scenario inputs
  // The F-009 contract allows only CHG-SIM-nnn change ids, so the three cases take the next three of that series.
  addCase("DQ-DIR-LEAVER", "directory-change", "CHG-SIM-015", "hub-wide", "general", ["TS-12", "TS-20"], ["SYS-001"]);
  addCase("DQ-DIR-MOVER", "directory-change", "CHG-SIM-016", "hub-wide", "general", ["TS-13"], ["SYS-001"]);
  addCase("DQ-DIR-REJOINER", "directory-change", "CHG-SIM-017", "hub-wide", "general", ["TS-12"], ["SYS-001"]);

  return { plan, patches, newRows, cases, leaverParts };
}
