// F-050 T012 (FR-050; SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10, SYN-GEN-06, SIM-DAT-01): the records the design
// system needs for its screens and its style guide, built from the case list `design-system-plan.json`. They join the
// records seed (SYS-006) through the same seed routing as the register items. Every value is invented; the same inputs
// always give the same items. Nothing is written by hand: a count in the case list is a count in the seed.
//
// What this file does not make: the internal person (the directory sync makes one per hub account, F-014 DEC-F014-15),
// the style-guide sample and the answer key (design-system-answer-key.ts and style-guide-sample.ts read the layout
// returned here, so the three always agree).
import { readFileSync } from "node:fs";
import {
  hubDaysBeforeT, hubRowId, makeHubRecordItem, recordOwnerFor, STAKEHOLDER_GROUP_ID, type Placement, type RecordPerson,
} from "./hub-records";
import type { PackItem, Sensitivity } from "./types";

// ---------------------------------------------------------------------------------------------
// The case list

export interface PlannedName { caseId: string; kind: string; given: string; family: string; positionTitle: string; initials: string }
export interface PlannedCommitment { caseId: string; title: string; status: "open" | "in-progress" | "done"; dueInDays: number }
export interface PlannedRisk { caseId: string; title: string; likelihood: number; consequence: number }
export interface PlannedCaptured { caseId: string; source: "email" | "calendar"; checked: "ai-suggested" | "confirmed"; subject: string; daysBeforeT: number }
export interface PlannedConversation { with: string; preview: string; daysBeforeT: number; unread: boolean; previewFieldHidden: boolean }
export interface TestUserProfile { role?: string; scope?: string; clearance?: Sensitivity; pick: number }

export interface DesignSystemPlan {
  referenceDate: string;
  peopleOrganisation: { name: string; scope: string; sensitivity: Sensitivity };
  names: PlannedName[];
  trust: { ringFences: string[]; levels: Sensitivity[] };
  unverifiedPerson: { caseId: string; given: string; family: string; positionTitle: string };
  internalPerson: { caseId: string };
  hiddenLevel: {
    caseId: string;
    hiddenOrganisation: { name: string; scope: string; sensitivity: Sensitivity };
    visibleUnit: { name: string; scope: string; sensitivity: Sensitivity };
  };
  multiPersonInteraction: {
    caseId: string; subject: string; daysBeforeT: number;
    people: Array<{ name: string; role: string }>;
    systemEntries: Array<{ caseId: string; type: "record-created" | "owner-changed"; summary: string; daysBeforeT: number }>;
  };
  captured: PlannedCaptured[];
  commitments: PlannedCommitment[];
  dueSoonDays: number;
  risks: PlannedRisk[];
  tiles: { caseId: string; person: string; quarterStart: string };
  trend: { caseId: string; person: string; label: string; months: Array<{ period: string; count: number }>; noSeriesCaseId: string; noSeriesPerson: string };
  chips: { caseId: string; person: string; topics: string[]; rolesThatMayAddAChip: string[] };
  conversations: { caseId: string; rows: PlannedConversation[] };
  masked: { caseId: string; subject: string; maskedField: string; scope: string; sensitivity: Sensitivity; daysBeforeT: number };
  buildStates: {
    features: string[];
    quickLinks: Record<string, string | null>;
    tabs: Record<string, string | null>;
    quickActions: Record<string, string | null>;
    quickActionRoles: string[];
  };
  testUserProfiles: Record<string, TestUserProfile>;
  testsByGroup: Record<string, string[]>;
}

export const DESIGN_SYSTEM_PLAN_PATH = "data/synthetic/config/design-system-plan.json";

export function loadDesignSystemPlan(): DesignSystemPlan {
  return JSON.parse(readFileSync(DESIGN_SYSTEM_PLAN_PATH, "utf8")) as DesignSystemPlan;
}

// ---------------------------------------------------------------------------------------------
// Numbers and small helpers

/** Design-system rows are numbered from 5001, clear of the register's (3001) and every earlier feature's rows. */
const FIRST = 5001;
const SIMULATION_GOVERNMENT_DOMAIN = "gov-sim.example";
/** The four stakeholder roles of hub-records.ts, rows 1 to 4. */
const ROLE_NUMBER: Record<string, number> = { Owner: 1, "Policy setter": 2, Regulator: 3, "Customer / developer": 4 };
const DAY_MS = 86_400_000;

const dayNumber = (isoDate: string) => Math.floor(Date.parse(`${isoDate.slice(0, 10)}T00:00:00Z`) / DAY_MS);
/** Days from a date to the pack's reference date (T): a date in the past is positive. */
export const daysBeforeReference = (referenceDate: string, isoDate: string) => dayNumber(referenceDate) - dayNumber(isoDate);

export const fullNameOf = (given: string, family: string) => (family ? `${given} ${family}` : given);

/** A work email on the government simulation domain; a one-word name has no dot. */
function workEmailOf(given: string, family: string): string {
  const part = (value: string) => value.toLowerCase().replace(/[^a-z]/g, "");
  return family ? `${part(given)}.${part(family)}@${SIMULATION_GOVERNMENT_DOMAIN}` : `${part(given)}@${SIMULATION_GOVERNMENT_DOMAIN}`;
}

// ---------------------------------------------------------------------------------------------
// The layout the key and the sample read

export type BoardColumn = "Open" | "In progress" | "Overdue" | "Done";
export type PinnedGroup = "overdue" | "due-soon" | "rest";

export interface LaidOutPerson { caseId: string; given: string; family: string; name: string; positionTitle: string; rowId: string; verified: boolean }
export interface LaidOutRecord { caseId: string; rowId: string; scope: string; sensitivity: Sensitivity }
export interface LaidOutCapture extends LaidOutRecord { source: "email" | "calendar"; checked: "ai-suggested" | "confirmed"; subject: string; daysBeforeT: number; ownerId: string }
export interface LaidOutCommitment extends LaidOutRecord {
  title: string; status: string; dueDate: string; boardColumn: BoardColumn; pinnedGroup: PinnedGroup;
}
export interface LaidOutRisk extends LaidOutRecord { title: string; likelihood: number; consequence: number }
export interface LaidOutTrendInteraction { rowId: string; period: string; occurredDate: string }

export interface DesignSystemLayout {
  plan: DesignSystemPlan;
  /** The organisation the people sit in, with its placement (a person is held where their organisation is). */
  unit: HomeOrganisation;
  people: LaidOutPerson[];
  unverified: LaidOutPerson;
  trustRecords: LaidOutRecord[];
  hidden: { parent: LaidOutRecord & { name: string }; child: LaidOutRecord & { name: string } };
  multi: LaidOutRecord & { subject: string; linkRoles: Array<{ person: string; roleName: string; roleId: string }> };
  captured: LaidOutCapture[];
  commitments: LaidOutCommitment[];
  risks: LaidOutRisk[];
  masked: LaidOutRecord & { subject: string };
  trendInteractions: LaidOutTrendInteraction[];
}

export interface HomeOrganisation { number: number; rowId: string; referenceName: string; placement: { scope: string; sensitivity: Sensitivity } }

export interface BuiltDesignSystem { items: PackItem[]; inventedNameItemIds: string[]; layout: DesignSystemLayout }

// ---------------------------------------------------------------------------------------------
// Rules the key and the items share

/** FR-032 (board columns; F-021 owns the meaning): a done commitment is Done, a past due date is Overdue, then by status. */
export function boardColumnOf(status: string, dueDaysFromReference: number): BoardColumn {
  if (status === "done") return "Done";
  if (dueDaysFromReference < 0) return "Overdue";
  return status === "in-progress" ? "In progress" : "Open";
}

/** The pinned group of a work record: overdue first, due within the plan's days next, then the rest (A-03). */
export function pinnedGroupOf(status: string, dueDaysFromReference: number, dueSoonDays: number): PinnedGroup {
  if (status === "done") return "rest";
  if (dueDaysFromReference < 0) return "overdue";
  return dueDaysFromReference <= dueSoonDays ? "due-soon" : "rest";
}

// ---------------------------------------------------------------------------------------------
// Build

/** The responsible person: the seeded user who owns the scope (hub-records.ts), so the owner can see the record. */
const ownerOf = (scope: string, people: readonly RecordPerson[]) => recordOwnerFor(scope, people);

function build(people: readonly RecordPerson[], plan: DesignSystemPlan): BuiltDesignSystem {
  const items: PackItem[] = [];
  const inventedNameItemIds: string[] = [];

  const placed = (scope: string, sensitivity: Sensitivity, responsible: RecordPerson, daysBeforeT: number): Placement => ({
    scope, sensitivity, responsiblePersonId: responsible.hubUserId, dateOffset: -daysBeforeT,
  });
  const responsible = (column: string | undefined) => ({ _srih_responsibleperson_value: column });
  const counter = new Map<string, number>();
  const next = (kind: string) => { const value = FIRST + (counter.get(kind) ?? 0); counter.set(kind, value - FIRST + 1); return value; };

  // The organisation the people sit in. It is a new one, not a register unit: a person in a register unit would change
  // that unit's last contact, which F-014's answer key works out from the register's own records only.
  const homePlan = plan.peopleOrganisation;
  const homeNumber = next("organisation");
  const homeOwner = ownerOf(homePlan.scope, people);
  const homeItem = makeHubRecordItem("organisation", homeNumber, {
    name: homePlan.name, _srih_group_value: STAKEHOLDER_GROUP_ID, srih_nextreviewdate: "2027-06-01", srih_source: "synthetic pack",
    srih_verified: true, ...responsible(homeOwner.hubUserId),
  }, placed(homePlan.scope, homePlan.sensitivity, homeOwner, 25), "general");
  items.push(homeItem);
  inventedNameItemIds.push(homeItem.itemId);
  const unit: HomeOrganisation = { number: homeNumber, rowId: hubRowId("organisation", homeNumber), referenceName: homePlan.name, placement: { scope: homePlan.scope, sensitivity: homePlan.sensitivity } };

  // People: the four name cases, then the unverified one. A person is held where their organisation is.
  const makePerson = (caseId: string, given: string, family: string, positionTitle: string, verified: boolean): LaidOutPerson => {
    const number = next("person");
    const owner = ownerOf(unit.placement.scope, people);
    const item = makeHubRecordItem("person", number, {
      firstname: given, lastname: family, fullname: fullNameOf(given, family),
      _parentcustomerid_value: unit.rowId, jobtitle: positionTitle, srih_branch: unit.referenceName,
      emailaddress1: workEmailOf(given, family), srih_persontype: "external", srih_personstatus: "active", srih_source: "synthetic pack",
      srih_verified: verified, ...responsible(owner.hubUserId),
    }, placed(unit.placement.scope, unit.placement.sensitivity, owner, number - FIRST + 1), "general-personal");
    items.push(item);
    inventedNameItemIds.push(item.itemId);
    return { caseId, given, family, name: fullNameOf(given, family), positionTitle, rowId: hubRowId("person", number), verified };
  };
  const laidOutPeople = plan.names.map((name) => makePerson(name.caseId, name.given, name.family, name.positionTitle, true));
  const unverified = makePerson(plan.unverifiedPerson.caseId, plan.unverifiedPerson.given, plan.unverifiedPerson.family, plan.unverifiedPerson.positionTitle, false);
  const personNamed = (caseId: string) => {
    const found = laidOutPeople.find((person) => person.caseId === caseId);
    if (!found) throw new Error(`design-system-plan-unknown-person ${caseId}`);
    return found;
  };

  const interaction = (subject: string, daysBeforeT: number, scope: string, sensitivity: Sensitivity, extra: Record<string, unknown> = {}) => {
    const number = next("interaction");
    const owner = ownerOf(scope, people);
    items.push(makeHubRecordItem("interaction", number, {
      srih_subject: subject, srih_interactiontype: "meeting", srih_occurredat: hubDaysBeforeT(daysBeforeT),
      srih_sourcetype: "synthetic", srih_status: "confirmed", srih_summary: `${subject}. Synthetic design-system case.`,
      ...responsible(owner.hubUserId), ...extra,
    }, placed(scope, sensitivity, owner, daysBeforeT), "sensitive"));
    return hubRowId("interaction", number);
  };
  const link = (personRowId: string, interactionRowId: string, roleName: string, daysBeforeT: number) => {
    const number = next("link");
    const owner = ownerOf(unit.placement.scope, people);
    const roleNumber = ROLE_NUMBER[roleName];
    if (roleNumber === undefined) throw new Error(`design-system-plan-unknown-role ${roleName}`);
    items.push(makeHubRecordItem("link", number, {
      _srih_person_value: personRowId, _srih_artefact_value: interactionRowId, srih_linktype: "attendee",
      _srih_role_value: hubRowId("role", roleNumber), srih_rolesource: "user", srih_linkdate: hubDaysBeforeT(daysBeforeT).slice(0, 10),
    }, placed(unit.placement.scope, "general", owner, daysBeforeT), "general"));
  };

  // A record at each sensitivity level in each ring fence (twelve). They are issues, not interactions: the access tests
  // of F-006 read interactions as only network or retail-facing, and a hub-wide interaction would change what they count.
  const trustRecords: LaidOutRecord[] = [];
  plan.trust.ringFences.forEach((scope, fenceIndex) => plan.trust.levels.forEach((sensitivity, levelIndex) => {
    const number = next("issue");
    const owner = ownerOf(scope, people);
    items.push(makeHubRecordItem("issue", number, {
      srih_title: `Design-system trust case ${scope} ${sensitivity}`, srih_issuetype: "issue", srih_status: "open",
      srih_stateofplay: "Synthetic design-system case.", srih_description: `A synthetic record held at ${sensitivity} in ${scope}.`, ...responsible(owner.hubUserId),
    }, placed(scope, sensitivity, owner, 30 + fenceIndex * 3 + levelIndex), "sensitive"));
    trustRecords.push({ caseId: `DS-TRUST-${fenceIndex * 3 + levelIndex + 1}`, rowId: hubRowId("issue", number), scope, sensitivity });
  }));

  // An organisation with a hidden level above a visible unit.
  const organisation = (name: string, scope: string, sensitivity: Sensitivity, parentRowId?: string) => {
    const number = next("organisation");
    const owner = ownerOf(scope, people);
    const item = makeHubRecordItem("organisation", number, {
      name, ...(parentRowId ? { _parentaccountid_value: parentRowId } : {}), _srih_group_value: STAKEHOLDER_GROUP_ID,
      srih_nextreviewdate: "2027-06-01", srih_source: "synthetic pack", srih_verified: true, ...responsible(owner.hubUserId),
    }, placed(scope, sensitivity, owner, 20 + number - FIRST), "general");
    items.push(item);
    inventedNameItemIds.push(item.itemId);
    return { caseId: plan.hiddenLevel.caseId, rowId: hubRowId("organisation", number), scope, sensitivity, name };
  };
  const hiddenParent = organisation(plan.hiddenLevel.hiddenOrganisation.name, plan.hiddenLevel.hiddenOrganisation.scope, plan.hiddenLevel.hiddenOrganisation.sensitivity);
  const hiddenChild = organisation(plan.hiddenLevel.visibleUnit.name, plan.hiddenLevel.visibleUnit.scope, plan.hiddenLevel.visibleUnit.sensitivity, hiddenParent.rowId);

  // An interaction with several people, each in a different role.
  const multiPlan = plan.multiPersonInteraction;
  const multiRowId = interaction(multiPlan.subject, multiPlan.daysBeforeT, unit.placement.scope, "general");
  const linkRoles = multiPlan.people.map((entry) => {
    const person = personNamed(entry.name);
    link(person.rowId, multiRowId, entry.role, multiPlan.daysBeforeT);
    return { person: person.caseId, roleName: entry.role, roleId: hubRowId("role", ROLE_NUMBER[entry.role]) };
  });
  const multi = { caseId: multiPlan.caseId, rowId: multiRowId, scope: unit.placement.scope, sensitivity: "general" as Sensitivity, subject: multiPlan.subject, linkRoles };

  // A captured email and a captured calendar item, each AI-suggested and confirmed.
  const captured: LaidOutCapture[] = plan.captured.map((entry) => {
    const rowId = interaction(entry.subject, entry.daysBeforeT, unit.placement.scope, "general", {
      // An interaction's status is draft or confirmed (record-store contract); an AI-suggested capture is a draft until a person confirms it.
      srih_sourcetype: entry.source, srih_status: entry.checked === "ai-suggested" ? "draft" : "confirmed",
      srih_interactiontype: entry.source === "email" ? "email" : "meeting",
    });
    const ownerId = ownerOf(unit.placement.scope, people).hubUserId;
    return { ...entry, rowId, scope: unit.placement.scope, sensitivity: "general", ownerId };
  });

  // Commitments in each board column, from the source interaction above; due dates are counted from the reference date.
  const commitments: LaidOutCommitment[] = plan.commitments.map((entry) => {
    const number = next("commitment");
    const owner = ownerOf(unit.placement.scope, people);
    const dueDate = hubDaysBeforeT(-entry.dueInDays).slice(0, 10);
    items.push(makeHubRecordItem("commitment", number, {
      srih_title: entry.title, srih_madeby: "client", srih_description: `${entry.title}. Synthetic design-system case.`,
      srih_status: entry.status, srih_duedate: dueDate, _srih_sourceinteraction_value: multiRowId, ...responsible(owner.hubUserId),
    }, placed(unit.placement.scope, "general", owner, 10 + number - FIRST), "sensitive"));
    return {
      caseId: entry.caseId, rowId: hubRowId("commitment", number), scope: unit.placement.scope, sensitivity: "general", title: entry.title,
      status: entry.status, dueDate, boardColumn: boardColumnOf(entry.status, entry.dueInDays), pinnedGroup: pinnedGroupOf(entry.status, entry.dueInDays, plan.dueSoonDays),
    };
  });

  // Risks spread across the five by five matrix.
  const risks: LaidOutRisk[] = plan.risks.map((entry) => {
    const number = next("risk");
    const owner = ownerOf(unit.placement.scope, people);
    items.push(makeHubRecordItem("risk", number, {
      srih_title: entry.title, srih_description: `${entry.title}. Synthetic design-system case.`, srih_actions: "Synthetic mitigation.",
      srih_likelihood: entry.likelihood, srih_consequence: entry.consequence, srih_rating: entry.likelihood * entry.consequence,
      srih_status: "open", srih_escalated: false, ...responsible(owner.hubUserId),
    }, placed(unit.placement.scope, "general", owner, 12 + number - FIRST), "sensitive"));
    return { ...entry, rowId: hubRowId("risk", number), scope: unit.placement.scope, sensitivity: "general" };
  });

  // A record with a field masked for a seeded user who holds no column profile (F-006 AM-05): the sentiment column.
  const maskedRowId = interaction(plan.masked.subject, plan.masked.daysBeforeT, plan.masked.scope, plan.masked.sensitivity, { srih_sentiment: "positive" });
  const masked = { caseId: plan.masked.caseId, rowId: maskedRowId, scope: plan.masked.scope, sensitivity: plan.masked.sensitivity, subject: plan.masked.subject };

  // A series of interactions per month for one person, and (by leaving them out) none for another. The date is the 10th
  // of a month, or the reference date itself for the month the reference date is in, so no interaction is in the future.
  // A month's count is the person's total for the month, so the meeting above that names this person counts towards its month.
  const trendPerson = personNamed(plan.trend.person);
  const alreadyLinked = (period: string) => (multiPlan.people.some((entry) => entry.name === plan.trend.person) && hubDaysBeforeT(multiPlan.daysBeforeT).slice(0, 7) === period ? 1 : 0);
  const trendInteractions: LaidOutTrendInteraction[] = plan.trend.months.flatMap((month) => Array.from({ length: Math.max(0, month.count - alreadyLinked(month.period)) }, (_, index) => {
    const reference = plan.referenceDate;
    const occurredDate = month.period === reference.slice(0, 7) ? reference : `${month.period}-10`;
    const daysBeforeT = daysBeforeReference(reference, occurredDate);
    const rowId = interaction(`Design-system series ${month.period} number ${index + 1}`, daysBeforeT, unit.placement.scope, "general");
    link(trendPerson.rowId, rowId, "Policy setter", daysBeforeT);
    return { rowId, period: month.period, occurredDate };
  }));

  const layout: DesignSystemLayout = {
    plan, unit, people: laidOutPeople, unverified, trustRecords,
    hidden: { parent: hiddenParent, child: hiddenChild }, multi, captured, commitments, risks, masked, trendInteractions,
  };
  return { items, inventedNameItemIds, layout };
}

/** Every design-system item, in a fixed order, with the layout the answer key and the style-guide sample read. */
export function buildDesignSystem(people: readonly RecordPerson[], plan: DesignSystemPlan = loadDesignSystemPlan()): BuiltDesignSystem {
  return build(people, plan);
}
