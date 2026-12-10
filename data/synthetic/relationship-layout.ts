// F-025 T023, T025 (FR-025, FR-028): data/synthetic/config/relationship-plan.json resolved to concrete rows: which
// assessments, interactions and owner assignments the pack adds, for which stakeholders of the earlier items, and by
// whom. The item generator writes these rows to the records seed, and the answer key works out its expectations from
// the same layout and the earlier rows, so neither reads the other and neither reads the hub's code.
import { readFileSync } from "node:fs";
import { hubDaysBeforeT, hubRowId, recordOwnerFor } from "./hub-records";
import { resolveTestUser, type TestUserProfile } from "./register-items";
import type { SeededHubUserEntry } from "./seeded-users";
import type { Sensitivity } from "./types";

export const RELATIONSHIP_PLAN_PATH = "data/synthetic/config/relationship-plan.json";

export type AssessedStatus = "strong" | "steady" | "cooling" | "at-risk";
export type Sentiment = "positive" | "neutral" | "negative";
export type AssignmentType = "primary-owner" | "secondary" | "steward";

interface PlannedAssessment {
  case: string; stakeholder?: string; days: number; status: AssessedStatus; sentiment: Sentiment | null;
  scores: [number, number, number, number]; by: string; comment: string | null;
}
export interface RelationshipPlan {
  marker: string;
  testUserProfiles: Record<string, TestUserProfile>;
  keyUsers: string[];
  /** Stakeholders that keep no assessment, so a heat-map cell can hold "Not assessed". */
  keepUnassessed: string[];
  weightConfigurations: Array<{ configurationId: string; weights: Record<"power" | "proximity" | "interest" | "urgency", number>; accepted: boolean; reversedPair?: [string, string]; field?: string }>;
  thresholdConfigurations: Array<{ configurationId: string; statuses: AssessedStatus[]; days: number; accepted: boolean; field?: string }>;
  comments: string[];
  cases: Array<{ caseId: string; stakeholder: string; testUser?: string; secondUser?: string; pageSize?: number }>;
  assessments: PlannedAssessment[];
  interactions: Array<{ key: string; case: string; subject: string; daysBeforeT: number; status: "confirmed" | "draft"; by: string }>;
  assignments: Array<{ case: string; stakeholder: string; user: string; type: AssignmentType; startDaysBeforeT: number; endDaysBeforeT?: number }>;
  validationInputs: Array<{ caseId: string; set: Record<string, unknown>; refusal: string; field: string }>;
  refusedSettings: Array<{ caseId: string; configurationId: string; refusal: string; field: string }>;
}

export const loadRelationshipPlan = (): RelationshipPlan => JSON.parse(readFileSync(RELATIONSHIP_PLAN_PATH, "utf8")) as RelationshipPlan;

/** A row of the records seed as the layout and the key read it: its placement and its form. */
export interface SeedRow { itemId: string; scope: string; sensitivity: Sensitivity; mockSeedForm: Record<string, unknown> }

export interface Stakeholder { id: string; kind: "person" | "organisation"; name: string; scope: string; sensitivity: Sensitivity; archived: boolean; organisationId: string | null }

export interface LaidAssessment {
  number: number; id: string; caseId: string | null; stakeholderId: string; scope: string; sensitivity: Sensitivity; assessedById: string;
  daysBeforeT: number; assessedOn: string; status: AssessedStatus; sentiment: Sentiment | null; power: number; proximity: number; interest: number; urgency: number; comment: string | null;
}
export interface LaidInteraction {
  number: number; id: string; linkNumber: number; linkId: string; internalLinkNumber: number; internalPersonId: string; internalRoleId: string; caseId: string; personId: string; subject: string; daysBeforeT: number; occurredAt: string;
  status: "confirmed" | "draft"; responsibleId: string; scope: string; sensitivity: Sensitivity; roleId: string;
}
export interface LaidAssignment {
  number: number; id: string; caseId: string; stakeholderId: string; userId: string; type: AssignmentType; startDaysBeforeT: number; endDaysBeforeT: number | null;
  scope: string; sensitivity: Sensitivity;
}
export interface LaidCase { caseId: string; stakeholderId: string; testUserId: string | null; secondUserId: string | null; pageSize: number | null }

export interface RelationshipLayout {
  plan: RelationshipPlan;
  userIds: Record<string, string>;
  cases: LaidCase[];
  assessments: LaidAssessment[];
  interactions: LaidInteraction[];
  assignments: LaidAssignment[];
}

// ---------------------------------------------------------------------------------------------
// Numbers and fixed values

/**
 * F-025's rows are numbered clear of every earlier feature's rows of the same kind, and in four digits (the records seed
 * schema allows 3 or 4): assessments and assignments from 8001, interactions from 9501 and their links from 9601 (two each).
 * The links start at 9601 because F-021, merged first, numbers its commitment links from 9501 in the same table.
 */
const FIRST_ASSESSMENT = 8001;
const FIRST_ASSIGNMENT = 8001;
const FIRST_INTERACTION = 9501;
const FIRST_LINK = 9601;
/** hub-records.ts: the internal people (rows 7 and 8) and the placeholder client role (row 5). */
const INTERNAL_PERSON_NUMBER: Record<string, number> = { network: 7, "retail-facing": 8 };
const CLIENT_ROLE_ID = hubRowId("role", 5);
/** FR-025 item 1: 6 placeholder assessments and 594 new ones. */
export const NEW_ASSESSMENT_COUNT = 594;
export const PLACEHOLDER_ASSESSMENT_COUNT = 6;
const STATUSES: readonly AssessedStatus[] = ["strong", "steady", "cooling", "at-risk"];
const SENTIMENTS: ReadonlyArray<Sentiment | null> = ["positive", "neutral", "negative", null];
const POLICY_SETTER_ROLE_ID = hubRowId("role", 2);
/** The oldest an assessment may be: inside the 24 months before T (731 days). */
const OLDEST_DAYS = 730;

const entitySetOf = (row: SeedRow) => String(row.mockSeedForm["@srih.entitySet"] ?? "");

/** Every active and archived stakeholder of the earlier items: external people and organisations. */
export function stakeholdersOf(rows: readonly SeedRow[]): Stakeholder[] {
  const people = rows.filter((row) => entitySetOf(row) === "contacts" && row.mockSeedForm.srih_persontype === "external").map((row): Stakeholder => ({
    id: String(row.mockSeedForm.contactid), kind: "person", name: String(row.mockSeedForm.fullname), scope: row.scope, sensitivity: row.sensitivity,
    archived: row.mockSeedForm.statecode === 1, organisationId: row.mockSeedForm._parentcustomerid_value ? String(row.mockSeedForm._parentcustomerid_value) : null,
  }));
  const organisations = rows.filter((row) => entitySetOf(row) === "accounts").map((row): Stakeholder => ({
    id: String(row.mockSeedForm.accountid), kind: "organisation", name: String(row.mockSeedForm.name), scope: row.scope, sensitivity: row.sensitivity,
    archived: row.mockSeedForm.statecode === 1, organisationId: null,
  }));
  return [...people, ...organisations];
}

/** Whole days from the confirmed interactions of a person (links and interactions both active), newest first, as UTC day counts before T. */
function daysSinceLastConfirmed(rows: readonly SeedRow[], personId: string): number | undefined {
  const confirmed = new Map<string, number>();
  for (const row of rows) {
    if (entitySetOf(row) === "srih_interactions" && row.mockSeedForm.srih_status === "confirmed" && row.mockSeedForm.statecode === 0) {
      confirmed.set(String(row.mockSeedForm.srih_interactionid), Date.parse(String(row.mockSeedForm.srih_occurredat)));
    }
  }
  const T = Date.UTC(2026, 11, 1);
  const days = rows.filter((row) => entitySetOf(row) === "srih_links" && row.mockSeedForm.statecode === 0 && row.mockSeedForm._srih_person_value === personId)
    .flatMap((row) => { const at = confirmed.get(String(row.mockSeedForm._srih_artefact_value)); return at === undefined ? [] : [Math.floor((T - at) / 86_400_000)]; });
  return days.length === 0 ? undefined : Math.min(...days);
}

/**
 * The plan resolved against the earlier rows. `earlierRows` are the records seed's rows without any of F-025's; the
 * generator passes the seed it has derived from every earlier item, and a test passes the generated seed filtered.
 */
export function layoutRelationships(users: readonly SeededHubUserEntry[], earlierRows: readonly SeedRow[], plan: RelationshipPlan = loadRelationshipPlan()): RelationshipLayout {
  const userIds = Object.fromEntries(Object.keys(plan.testUserProfiles).map((name) => [name, resolveTestUser(name, users, plan).hubUserId]));
  const stakeholders = stakeholdersOf(earlierRows);
  const byId = new Map(stakeholders.map((stakeholder) => [stakeholder.id, stakeholder]));
  const stakeholderOf = (id: string): Stakeholder => {
    const found = byId.get(id);
    if (!found) throw new Error(`relationship-plan-unknown-stakeholder ${id}`);
    return found;
  };
  const caseStakeholder = (caseId: string) => plan.cases.find((planned) => planned.caseId === caseId)?.stakeholder ?? (() => { throw new Error(`relationship-plan-unknown-case ${caseId}`); })();

  const cases = plan.cases.map((planned): LaidCase => {
    stakeholderOf(planned.stakeholder);
    return {
      caseId: planned.caseId, stakeholderId: planned.stakeholder, testUserId: planned.testUser ? userIds[planned.testUser] : null,
      secondUserId: planned.secondUser ? userIds[planned.secondUser] : null, pageSize: planned.pageSize ?? null,
    };
  });

  // The cases that depend on what the earlier items already say: stop if they have moved, so a case never lies.
  const never = (caseId: string) => daysSinceLastConfirmed(earlierRows, caseStakeholder(caseId));
  for (const caseId of ["ASM-STALE-60", "ASM-NEVER"]) {
    if (never(caseId) !== undefined) throw new Error(`relationship-plan-case-not-never-contacted ${caseId}`);
  }
  // CR-F025-10: the 74-day and draft-only cases sit on people F-016's timeline tests and key do not read, and who had contact
  // before. Their earlier contact must be older than the contact the plan gives them, so the planned day stays their last contact.
  for (const caseId of ["ASM-STALE-74", "ASM-DRAFT-ONLY"]) {
    const planned = Math.min(...plan.interactions.filter((one) => one.case === caseId && one.status === "confirmed").map((one) => one.daysBeforeT));
    const earlier = never(caseId);
    if (earlier !== undefined && earlier <= planned) throw new Error(`relationship-plan-case-has-newer-contact ${caseId}`);
  }
  if (never("ASM-STALE-61") !== 61) throw new Error(`relationship-plan-stale-61-is-${never("ASM-STALE-61")}`);

  // Assessments: the plan's own, then the bulk that brings the new total to 594.
  let next = FIRST_ASSESSMENT;
  const laid: LaidAssessment[] = [];
  const add = (caseId: string | null, stakeholderId: string, assessedById: string, days: number, status: AssessedStatus, sentiment: Sentiment | null,
    scores: readonly number[], comment: string | null) => {
    const stakeholder = stakeholderOf(stakeholderId);
    const number = next++;
    laid.push({
      number, id: hubRowId("assessment", number), caseId, stakeholderId, scope: stakeholder.scope, sensitivity: stakeholder.sensitivity, assessedById,
      daysBeforeT: days, assessedOn: hubDaysBeforeT(days), status, sentiment, power: scores[0], proximity: scores[1], interest: scores[2], urgency: scores[3], comment,
    });
  };
  for (const planned of plan.assessments) {
    add(planned.case, planned.stakeholder ?? caseStakeholder(planned.case), userIds[planned.by], planned.days, planned.status, planned.sentiment, planned.scores, planned.comment);
  }

  // The bulk goes to every stakeholder the plan does not name, so no case's latest assessment is ever moved.
  const named = new Set<string>([...plan.keepUnassessed, ...plan.cases.map((planned) => planned.stakeholder),...plan.assessments.flatMap((planned) => (planned.stakeholder ? [planned.stakeholder] : []))]);
  // The organisation of F-014's widest-name case has no people and no place on a heat map; the archived are never listed.
  const eligible = stakeholders.filter((stakeholder) => !named.has(stakeholder.id) && !stakeholder.archived && stakeholder.name.length <= 100)
    .sort((first, second) => first.id.localeCompare(second.id));
  const bulk = NEW_ASSESSMENT_COUNT - laid.length;
  if (bulk < 0 || eligible.length === 0) throw new Error("relationship-plan-assessment-count");
  const usedDays = new Map<string, Set<number>>();
  const comments = plan.comments;
  for (let g = 0; g < bulk; g += 1) {
    const stakeholder = eligible[g % eligible.length];
    const round = Math.floor(g / eligible.length);
    // A stakeholder's assessments never share a day, so the latest is never decided by a tie.
    const taken = usedDays.get(stakeholder.id) ?? new Set<number>();
    let days = 5 + ((g * 131) % (OLDEST_DAYS - 5));
    while (taken.has(days)) days = days >= OLDEST_DAYS ? 5 : days + 1;
    taken.add(days);
    usedDays.set(stakeholder.id, taken);
    const scores = [(g % 5) + 1, ((g * 2 + Math.floor(g / 5)) % 5) + 1, ((g * 3 + Math.floor(g / 7)) % 5) + 1, ((g * 4 + Math.floor(g / 3)) % 5) + 1];
    add(null, stakeholder.id, recordOwnerFor(stakeholder.scope, users).hubUserId, days, STATUSES[(g + round) % STATUSES.length], SENTIMENTS[(g * 5 + 1) % SENTIMENTS.length],
      scores, g % 5 === 0 ? null : comments[g % comments.length]);
  }

  // Interactions and the links that carry them to the person (a contact the answer key counts, or a draft it must not).
  const interactions = plan.interactions.map((planned, index): LaidInteraction => {
    const person = stakeholderOf(caseStakeholder(planned.case));
    const number = FIRST_INTERACTION + index;
    const linkNumber = FIRST_LINK + 2 * index;
    return {
      number, id: hubRowId("interaction", number), linkNumber, linkId: hubRowId("link", linkNumber), internalLinkNumber: linkNumber + 1,
      internalPersonId: hubRowId("person", INTERNAL_PERSON_NUMBER[person.scope] ?? 7), internalRoleId: CLIENT_ROLE_ID, caseId: planned.case, personId: person.id, subject: planned.subject,
      daysBeforeT: planned.daysBeforeT, occurredAt: hubDaysBeforeT(planned.daysBeforeT), status: planned.status, responsibleId: userIds[planned.by],
      scope: person.scope, sensitivity: person.sensitivity, roleId: POLICY_SETTER_ROLE_ID,
    };
  });

  const assignments = plan.assignments.map((planned, index): LaidAssignment => {
    const stakeholder = stakeholderOf(planned.stakeholder);
    const number = FIRST_ASSIGNMENT + index;
    return {
      number, id: hubRowId("relationship-assignment", number), caseId: planned.case, stakeholderId: planned.stakeholder, userId: userIds[planned.user], type: planned.type,
      startDaysBeforeT: planned.startDaysBeforeT, endDaysBeforeT: planned.endDaysBeforeT ?? null, scope: stakeholder.scope, sensitivity: stakeholder.sensitivity,
    };
  });

  return { plan, userIds, cases, assessments: laid, interactions, assignments };
}
