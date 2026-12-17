// F-031 T027 to T032 (FR-025, FR-027; data-model section 9): data/synthetic/config/data-quality-plan.json resolved against the
// records of every earlier item. It decides which new rows the pack adds: the people, organisations, issues and positions that carry
// each data quality case (a steward, a review date, a mark), the interactions, links and owner assignments of the stale and digest
// cases, the settings and the digest choices. It never writes a column on an EARLIER row (pr feedback 4, ruling 1: F-031 may add
// rows; it may not change an earlier feature's row, link, assignment, date, count, position or answer key). Every new row is an item
// of the pack, `PACK-DQ-nnnn`. Every date is an offset from T (2026-12-01); every name comes from the plan or is a numbered
// "Synth Dq..." name (written at build time under WVR-002). The answer key reads the final rows, not this layout, so neither can hide
// a defect in the other.
import { readFileSync } from "node:fs";
import {
  hubRowId, POLICY_SETTER_ROLE_ID, recordOwnerFor, rowIdOf, STAKEHOLDER_GROUP_ID, type HubKind, type RecordPerson,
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
// The records the layout adds

const TYPE_OF_SET: Record<string, StewardType> = { contacts: "person", accounts: "organisation", srih_issues: "issue", srih_positions: "position" };
const TWO_SCOPES = ["network", "retail-facing"] as const;
type TeamScope = (typeof TWO_SCOPES)[number];
const GENERAL_OR_SENSITIVE: readonly Sensitivity[] = ["general", "sensitive"];
const entitySetOf = (row: { mockSeedForm: Form }) => String(row.mockSeedForm["@srih.entitySet"] ?? "");
/** One record this step adds. `write` puts columns on its own row (never on an earlier one). */
interface Rec {
  id: string; type: StewardType; scope: string; sensitivity: Sensitivity; form: Form; itemId: string; archived: boolean;
  write: (columns: Form) => void;
}

/** What `layoutDataQuality` needs from the earlier rows: the highest row number of each table, and how many unverified, Moved and Left people there are. */
export function layoutDataQuality(users: readonly RecordPerson[], world: readonly WorldRow[], disabledAccountIds: readonly string[],
  plan: DataQualityPlan = loadDataQualityPlan()): DataQualityLayout {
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
    position: "srih_positions", person: "contacts", organisation: "accounts", issue: "srih_issues", interaction: "srih_interactions", link: "srih_links",
    "relationship-assignment": "srih_relationshipassignments", setting: "srih_settings", "digest-choice": "srih_digestchoices",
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

  // ---- the earlier rows are only read: how many unverified, Moved and Left people and organisations they already hold
  const earlierStakeholders = world.filter((row) => !row.itemId.startsWith("FAULT-") && ["contacts", "accounts"].includes(entitySetOf(row))
    && (TWO_SCOPES as readonly string[]).includes(row.scope) && row.mockSeedForm.statecode === 0 && row.mockSeedForm.srih_removal === undefined
    && row.mockSeedForm.srih_persontype !== "internal");
  const alreadyUnverified = earlierStakeholders.filter((row) => row.mockSeedForm.srih_verified === false);
  const alreadyMoved = earlierStakeholders.filter((row) => entitySetOf(row) === "contacts" && row.mockSeedForm.srih_personstatus === "moved");
  const alreadyLeft = earlierStakeholders.filter((row) => entitySetOf(row) === "contacts" && row.mockSeedForm.srih_personstatus === "left");
  const earlierCase = (row: WorldRow): { id: string; type: StewardType; scope: string; sensitivity: Sensitivity } =>
    ({ id: String(rowIdOf(row.mockSeedForm)), type: TYPE_OF_SET[entitySetOf(row)], scope: row.scope, sensitivity: row.sensitivity });

  // ---- the new records
  const recs: Rec[] = [];
  let serial = 0;
  const hostOrganisation = {} as Record<TeamScope, Rec>;
  const record = (type: StewardType, columns: Form, scope: string, sensitivity: Sensitivity, daysBeforeT = 14): Rec => {
    serial += 1;
    const label = String(serial).padStart(3, "0");
    const base: Form = { _srih_responsibleperson_value: owners(scope) };
    let form: Form;
    let dataClass: NewRow["dataClass"] = "general";
    if (type === "organisation") {
      form = { name: `Synthetic Organisation DQ-${label}`, _srih_group_value: STAKEHOLDER_GROUP_ID, srih_organisationtype: "agency", srih_status: "active", ...base, ...columns };
    } else if (type === "person") {
      const host = hostOrganisation[scope as TeamScope];
      form = {
        firstname: "Synth", lastname: `DqPerson${label}`, fullname: `Synth DqPerson${label}`, _parentcustomerid_value: host?.id, jobtitle: "Policy officer",
        // No work email: the document pack's safety check (SYN-SAF-09) allows no address in a new item. A new person is "not complete" on that field.
        srih_persontype: "external", srih_personstatus: "active", srih_source: "synthetic pack", srih_verified: true,
        ...base, ...columns,
      };
      dataClass = "general-personal";
    } else if (type === "issue") {
      form = { srih_title: `Synthetic data quality issue DQ-${label}`, srih_issuetype: "issue", srih_status: "open", srih_description: `A synthetic issue for a data quality case ${label}.`, ...base, ...columns };
      dataClass = "sensitive";
    } else {
      form = { srih_title: `Synthetic data quality position DQ-${label}`, srih_positiontype: "policy", srih_status: "draft", ...base, ...columns };
    }
    const kind: HubKind = type;
    const row = addRow(kind, form, scope, sensitivity, daysBeforeT, dataClass);
    const rec: Rec = {
      id: hubRowId(kind, row.number), type, scope, sensitivity, form, itemId: row.itemId, archived: form.statecode === 1,
      write: (written) => Object.assign(form, written),
    };
    recs.push(rec);
    return rec;
  };
  // One organisation of each scope hosts the new people (a person's organisation is a link of the person's own row, so no earlier organisation changes).
  for (const scope of TWO_SCOPES) hostOrganisation[scope] = record("organisation", {}, scope, "general", 30);

  const networkSteward = person("networkSteward");
  const retailSteward = person("retailSteward");
  const stewardOfScope = (scope: string) => (scope === "retail-facing" ? retailSteward : networkSteward);
  const reviewDate = new Map<string, number>();
  const stewardOf = new Map<string, string | undefined>();
  const setCase = (caseId: string, rec: { id: string; type: StewardType; scope: string; sensitivity: Sensitivity }, usedBy: string[]) =>
    addCase(caseId, rec.type, rec.id, rec.scope, rec.sensitivity, usedBy);
  const types: readonly StewardType[] = ["person", "organisation", "issue", "position"];
  const many = (count: number, type: StewardType, scope: string, levels: readonly Sensitivity[] = GENERAL_OR_SENSITIVE): Rec[] =>
    Array.from({ length: count }, (_, index) => record(type, {}, scope, levels[index % levels.length]));

  // ---- no steward: 8 Network and 4 Retail-facing, all four types (the new records among them name none)
  const none = [
    ...types.flatMap((type) => many(2, type, "network")),
    ...types.flatMap((type) => many(1, type, "retail-facing")),
  ];
  none.forEach((rec, index) => { stewardOf.set(rec.id, undefined); setCase(`DQ-NO-STEWARD-${index + 1}`, rec, ["TS-04", "TS-39"]); });

  // ---- steward not eligible: disabled account, no SRIH Data Steward, the Network steward on a Retail-facing record
  const disabled = disabledAccountIds[0];
  if (disabled === undefined) throw new Error("data-quality-plan-no-disabled-account");
  const [ineligibleDisabled] = many(1, "person", "network");
  const [ineligibleNoRole] = many(1, "organisation", "network");
  const [ineligibleScope] = many(1, "issue", "retail-facing");
  stewardOf.set(ineligibleDisabled.id, disabled);
  stewardOf.set(ineligibleNoRole.id, plan.stewards.withoutDataStewardRole);
  stewardOf.set(ineligibleScope.id, networkSteward);
  setCase("DQ-STEWARD-INELIGIBLE-DISABLED", ineligibleDisabled, ["TS-04", "TS-39"]);
  setCase("DQ-STEWARD-INELIGIBLE-NO-ROLE", ineligibleNoRole, ["TS-04", "TS-39"]);
  setCase("DQ-STEWARD-INELIGIBLE-OTHER-SCOPE", ineligibleScope, ["TS-04", "TS-16", "TS-39"]);

  // ---- review dates before T, due on T, and soon after
  const offsets = plan.reviewOffsetsDays;
  const overduePeople = [...many(5, "person", "network"), ...many(4, "organisation", "network")];
  overduePeople.forEach((rec, index) => { reviewDate.set(rec.id, offsets.overduePeopleAndOrganisations[index]); stewardOf.set(rec.id, networkSteward); setCase(`DQ-REVIEW-OVERDUE-${index + 1}`, rec, ["TS-14", "TS-39"]); });
  // The four Network positions carry the titles the plan names (invented, WVR-002).
  const overduePositions = [
    ...plan.names.positions.map((title) => record("position", { srih_title: title }, "network", "general")),
    ...many(1, "position", "retail-facing"),
  ];
  overduePositions.forEach((rec, index) => {
    reviewDate.set(rec.id, index < 4 ? offsets.overduePositionsNetwork[index] : offsets.overduePositionRetail[0]);
    stewardOf.set(rec.id, index < 4 ? networkSteward : retailSteward);
    setCase(`DQ-POSITION-OVERDUE-${index + 1}`, rec, ["TS-14", "TS-39"]);
  });
  const [dueToday] = many(1, "person", "network");
  reviewDate.set(dueToday.id, 0);
  stewardOf.set(dueToday.id, networkSteward);
  setCase("DQ-REVIEW-DUE-TODAY", dueToday, ["TS-14", "TS-39"]);
  const soon = [...many(1, "organisation", "network"), ...many(1, "person", "retail-facing"), ...many(1, "organisation", "retail-facing")];
  soon.forEach((rec, index) => { reviewDate.set(rec.id, offsets.soon[index]); setCase(`DQ-REVIEW-SOON-${index + 1}`, rec, ["TS-14", "TS-39"]); });

  // ---- unverified: the earlier ones only. FR-025 asks for 14 in all, but the pack's unverified count at T (SYN section 9, V-UNVERIFIED-AT-T = 3)
  // is an earlier feature's pinned volume (tests/fixtures/messaging-seed), and a new unverified row would change it, so this step adds none
  // (pr feedback 4, ruling 1). The count FR-025 asks for is left unmet and listed for the owner (OI-F031-PACK-01).
  alreadyUnverified.map(earlierCase).forEach((rec, index) => setCase(`DQ-UNVERIFIED-${index + 1}`, rec, ["TS-04", "TS-18", "TS-39"]));

  // ---- Moved and Left external people: at least 3 of each (the earlier ones count, the rest are new rows)
  const moved = Array.from({ length: Math.max(0, 3 - alreadyMoved.length) }, (_, index) => record("person", { srih_personstatus: "moved" }, TWO_SCOPES[index % 2], "general"));
  const left = Array.from({ length: Math.max(0, 3 - alreadyLeft.length) }, (_, index) => record("person", { srih_personstatus: "left" }, TWO_SCOPES[index % 2], "general"));
  [...alreadyMoved.map(earlierCase), ...moved].forEach((rec, index) => setCase(`DQ-EXTERNAL-MOVED-${index + 1}`, rec, ["TS-15", "TS-39"]));
  [...alreadyLeft.map(earlierCase), ...left].forEach((rec, index) => setCase(`DQ-EXTERNAL-LEFT-${index + 1}`, rec, ["TS-15", "TS-39"]));

  // ---- primary owners: a new record has none unless a case below gives it one; six of the overdue ones stand for "no primary owner"
  overduePeople.slice(0, 6).forEach((rec, index) => setCase(`DQ-NO-PRIMARY-OWNER-${index + 1}`, rec, ["TS-39"]));
  const assign = (rec: { id: string; scope: string; sensitivity: Sensitivity }, user: string, type: "primary-owner" | "secondary", startDaysBeforeT: number) => {
    addRow("relationship-assignment", {
      _srih_internaluser_value: user, _srih_stakeholder_value: rec.id, srih_assignmenttype: type, srih_start: dateAfterT(-startDaysBeforeT),
    }, rec.scope, rec.sensitivity, startDaysBeforeT, "general-personal");
  };
  // The Retail-facing steward (the leaver of the directory case) holds three parts of new Retail-facing people, and stewards the Retail-facing overdue position.
  const leaverRecs = many(3, "person", "retail-facing", ["general"]);
  assign(leaverRecs[0], retailSteward, "primary-owner", 40);
  assign(leaverRecs[1], retailSteward, "primary-owner", 41);
  assign(leaverRecs[2], retailSteward, "secondary", 30);
  leaverRecs.forEach((rec, index) => setCase(`DQ-LEAVER-PART-${index + 1}`, rec, ["TS-12", "TS-20"]));
  const leaverParts = ["DQ-LEAVER-PART-1", "DQ-LEAVER-PART-2", "DQ-LEAVER-PART-3", "DQ-POSITION-OVERDUE-5"];

  // ---- the stale cases: four new people, one interaction each, linked to the person
  const subjects = [...plan.names.interactions];
  // The plan names fourteen subjects; the three stale-boundary meetings and the hidden contact's need numbered ones of the same kind.
  let numbered = 0;
  const subjectFor = (): string => subjects.shift() ?? `Synthetic data quality meeting ${String((numbered += 1)).padStart(2, "0")}`;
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
  const [draftOnlyName] = plan.names.people;
  // The earlier pack already holds the 60 and 61 day pair and the person whose only recent contact is restricted (earlier features planted
  // them); they are only read here, and named as cases. It holds no person whose only recent interaction is a draft, so one new external
  // person (the invented name the plan holds) is that case.
  const interactionsById = new Map(world.filter((row) => entitySetOf(row) === "srih_interactions").map((row) => [String(row.mockSeedForm.srih_interactionid), row]));
  const contactDayOf = (personId: string): number | undefined => {
    const days = world.filter((row) => entitySetOf(row) === "srih_links" && row.mockSeedForm._srih_person_value === personId).flatMap((one) => {
      const meeting = interactionsById.get(String(one.mockSeedForm._srih_artefact_value));
      return meeting?.mockSeedForm.srih_status === "confirmed" && meeting.mockSeedForm.srih_removal === undefined
        ? [Math.round((Date.parse(String(meeting.mockSeedForm.srih_occurredat)) - Date.UTC(T_YEAR, T_MONTH, 1)) / 86_400_000)] : [];
    });
    return days.length === 0 ? undefined : Math.max(...days);
  };
  const livePeople = earlierStakeholders.filter((row) => entitySetOf(row) === "contacts");
  const onlyOf = (need: string, matching: WorldRow[]) => {
    if (matching.length !== 1) throw new Error(`data-quality-plan-pack-holds ${matching.length} ${need}, not 1`);
    return earlierCase(matching[0]);
  };
  const stale60 = onlyOf("people at 60 days", livePeople.filter((row) => contactDayOf(String(rowIdOf(row.mockSeedForm))) === -60));
  const stale61 = onlyOf("people at 61 days", livePeople.filter((row) => contactDayOf(String(rowIdOf(row.mockSeedForm))) === -61));
  const hiddenContact = onlyOf("people with only a restricted recent contact", livePeople.filter((row) => {
    const id = String(rowIdOf(row.mockSeedForm));
    const meetings = world.filter((one) => entitySetOf(one) === "srih_links" && one.mockSeedForm._srih_person_value === id)
      .map((one) => interactionsById.get(String(one.mockSeedForm._srih_artefact_value)));
    return meetings.length > 0 && meetings.every((meeting) => meeting?.sensitivity === "restricted" && meeting.mockSeedForm.srih_status === "confirmed" && (contactDayOf(id) ?? -999) >= -60);
  }));
  const draftOnly = record("person", {
    firstname: draftOnlyName.split(" ")[0], lastname: draftOnlyName.split(" ").slice(1).join(" "), fullname: draftOnlyName,
  }, "network", "general", 30);
  const draft = interaction("network", "general", 5, { srih_status: "draft" }); link(draftOnly.id, draft, POLICY_SETTER_ROLE_ID);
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
  const digestRecord = (type: StewardType, scope: string, levels: readonly Sensitivity[] = ["general"], columns: Form = {}): Rec => record(type, columns, scope, levels[0]);
  const secondary = (rec: Rec, alias: UserAlias) => assign(rec, person(alias), "secondary", 30);
  // These meetings occurred well before the window and were confirmed inside it, and in different months: the reports seed refuses
  // a pack where one month holds over a quarter of the interactions (SB-RPT-04).
  const earlierOccurrence = (index: number): number => [33, 71, 35, 73, 37, 75, 39, 77, 41, 79][index % 10];
  plan.digestUsers.forEach((alias, index) => {
    const when = datesOf(alias);
    const changed = digestRecord("organisation", "network");
    const recertified = digestRecord("organisation", "network");
    const confirmedPerson = digestRecord("person", "network");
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
    const rec = digestRecord(type, "network");
    secondary(rec, engager);
    rec.write(kind === "RECERT"
      ? { srih_lastrecertifiedon: momentOf(inWindow.daysBeforeT, inWindow.time), modifiedon: momentOf(inWindow.daysBeforeT, inWindow.time) }
      : { modifiedon: momentOf(inWindow.daysBeforeT, inWindow.time) });
    setCase(`DQ-DIGEST-EDIT-${kind}`, rec, ["TS-24"]);
  });
  const linkedOnly = digestRecord("person", "network");
  secondary(linkedOnly, engager);
  const linkedChange = interaction("network", "general", 40, { srih_status: "confirmed", modifiedon: momentOf(inWindow.daysBeforeT, inWindow.time) });
  link(linkedOnly.id, linkedChange, POLICY_SETTER_ROLE_ID);
  setCase("DQ-DIGEST-LINKED-ONLY", linkedOnly, ["TS-24"]);
  meetingCase("DQ-DIGEST-MEETING-LINKED-ONLY", linkedChange, ["TS-24"]);
  const recertThenEdit = digestRecord("organisation", "network");
  secondary(recertThenEdit, engager);
  recertThenEdit.write({ srih_lastrecertifiedon: momentOf(inWindow.daysBeforeT + 2, "03:00"), modifiedon: momentOf(inWindow.daysBeforeT, "03:00") });
  setCase("DQ-DIGEST-RECERT-THEN-EDIT", recertThenEdit, ["TS-24"]);
  const confirmedInside = digestRecord("person", "network");
  secondary(confirmedInside, engager);
  const earlyOccurred = interaction("network", "general", 20, confirmedAt(inWindow.daysBeforeT));
  link(confirmedInside.id, earlyOccurred, POLICY_SETTER_ROLE_ID);
  setCase("DQ-DIGEST-CONFIRMED-INSIDE", confirmedInside, ["TS-24"]);
  meetingCase("DQ-DIGEST-MEETING-CONFIRMED-INSIDE", earlyOccurred, ["TS-24"]);
  const occurredInside = digestRecord("person", "network");
  secondary(occurredInside, engager);
  const lateConfirmed = interaction("network", "general", inWindow.daysBeforeT, confirmedAt(plan.digestDates.outsideWindowDaysBeforeT));
  link(occurredInside.id, lateConfirmed, POLICY_SETTER_ROLE_ID);
  setCase("DQ-DIGEST-OCCURRED-INSIDE", occurredInside, ["TS-24"]);
  meetingCase("DQ-DIGEST-MEETING-OCCURRED-INSIDE", lateConfirmed, ["TS-24"]);

  // The S&E leads' section: two roles, the other scope, a restricted item, and a retired role.
  const twoRoles = interaction("network", "general", earlierOccurrence(6), confirmedAt(inWindow.daysBeforeT));
  const roleA = digestRecord("person", "network");
  const roleB = digestRecord("person", "network");
  link(roleA.id, twoRoles, POLICY_SETTER_ROLE_ID); link(roleB.id, twoRoles, hubRowId("role", 3));
  setCase("DQ-DIGEST-TWO-ROLES", roleA, ["TS-26"]);
  meetingCase("DQ-DIGEST-MEETING-TWO-ROLES", twoRoles, ["TS-26"]);
  const otherScopePerson = digestRecord("person", "retail-facing");
  const otherScope = interaction("retail-facing", "general", earlierOccurrence(7), confirmedAt(inWindow.daysBeforeT));
  link(otherScopePerson.id, otherScope, POLICY_SETTER_ROLE_ID);
  setCase("DQ-DIGEST-OTHER-SCOPE", otherScopePerson, ["TS-24", "TS-26"]);
  meetingCase("DQ-DIGEST-MEETING-OTHER-SCOPE", otherScope, ["TS-24", "TS-26"]);
  const restrictedPerson = digestRecord("person", "network", ["restricted"]);
  const restrictedMeeting = interaction("network", "restricted", earlierOccurrence(8), confirmedAt(inWindow.daysBeforeT));
  link(restrictedPerson.id, restrictedMeeting, POLICY_SETTER_ROLE_ID);
  // A second, general link keeps this person from being the pack's one person whose only recent contact is restricted (that case is an earlier person).
  link(restrictedPerson.id, twoRoles, POLICY_SETTER_ROLE_ID);
  setCase("DQ-DIGEST-RESTRICTED", restrictedPerson, ["TS-25", "TS-26"]);
  meetingCase("DQ-DIGEST-MEETING-RESTRICTED", restrictedMeeting, ["TS-25", "TS-26"]);
  const retiredPerson = digestRecord("person", "network");
  const retiredMeeting = interaction("network", "general", earlierOccurrence(9), confirmedAt(inWindow.daysBeforeT));
  link(retiredPerson.id, retiredMeeting, RETIRED_ROLE_ID);
  setCase("DQ-DIGEST-RETIRED-ROLE", retiredPerson, ["TS-26"]);
  meetingCase("DQ-DIGEST-MEETING-RETIRED-ROLE", retiredMeeting, ["TS-26"]);
  const hiddenField = digestRecord("person", "network");
  secondary(hiddenField, engager);
  hiddenField.write({ srih_source: plan.hiddenFieldCanary, modifiedon: momentOf(inWindow.daysBeforeT, inWindow.time) });
  setCase("DQ-DIGEST-HIDDEN-FIELD", hiddenField, ["TS-25"]);
  // An archived Retail-facing person changed in the window: the digest never lists it.
  const archived = digestRecord("person", "retail-facing", ["general"], { statecode: 1 });
  archived.write({ modifiedon: momentOf(inWindow.daysBeforeT, inWindow.time) });
  setCase("DQ-DIGEST-ARCHIVED", archived, ["TS-24"]);

  // ---- steward and review date on every new record that no case above decided, and the baseline last-changed date on every person and organisation
  const baseline = momentOf(plan.digestDates.baselineDaysBeforeT, "02:00");
  let ordinary = 0;
  for (const rec of recs.filter((one) => !one.archived)) {
    const named = stewardOf.has(rec.id) ? stewardOf.get(rec.id) : stewardOfScope(rec.scope);
    const columns: Form = {};
    if (named !== undefined) columns._srih_steward_value = named;
    if (rec.type !== "issue") {
      const offset = reviewDate.get(rec.id) ?? offsets.ordinaryFirst + ((ordinary++ * 11) % offsets.ordinarySpread);
      columns.srih_nextreviewdate = dateAfterT(offset);
    }
    rec.write(columns);
  }
  // A digest case has already written its own last-changed date; every other new person and organisation was last changed long ago, so
  // the seed's start-time default cannot make it look changed in the digest window.
  for (const rec of recs.filter((one) => one.type === "person" || one.type === "organisation")) {
    if (rec.form.modifiedon === undefined) rec.write({ modifiedon: baseline });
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

  return { plan, newRows, cases, leaverParts };
}

