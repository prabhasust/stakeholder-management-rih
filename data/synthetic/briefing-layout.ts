// F-030 T010 (FR-027, FR-029, FR-030; CR-F030-09): data/synthetic/config/briefing-plan.json resolved to concrete records: the
// organisations, people, issues, positions, commitments, risks, assessments, assignments, interactions and links the briefing
// subjects of FR-030 need, who owns each, and the four calendar meetings. The item generator writes these to the records
// seed and the calendar seed, and the answer key works out what each user should see from the same layout, so neither reads
// the other and neither reads the hub's code. Every value is invented; the same plan and users always give the same layout.
// Rows are numbered from 30001 in each table (F-034's administration rows go to 20015, every other feature's to 10551), so no earlier row moves.
import { readFileSync } from "node:fs";
import { uuidV5 } from "./activity-layout";
import { hubRowId, recordOwnerFor, type RecordPerson } from "./hub-records";
import type { Sensitivity } from "./types";

export const BRIEFING_PLAN_PATH = "data/synthetic/config/briefing-plan.json";

/** The first row number of each table. 20015 is the highest an earlier feature holds (F-034's administration rows), so 30001 is free in every table. */
const FIRST_NUMBER = 30001;

/** The namespace of F-020's uuid v5 rule (`SRIH_AI_SUGGESTION_NAMESPACE`), copied here because the generator never imports the BFF. */
const F020_NAMESPACE = "b7d1e4a2-5c39-4f86-a0d2-9e3c6f18b574";
/** Microsoft Graph's id style in the calendar seed (outlook-seed-common.ts GRAPH_ID_PREFIX). */
const GRAPH_ID_PREFIX = "AAMkAD-";

// ---------------------------------------------------------------------------------------------
// The plan file

export type TimeFrame = "last-6-weeks" | "last-3-months" | "last-6-months" | "last-12-months" | "last-24-months";
export interface PlanLink { person: string; role: string }
interface PlanPlace { scope: string; sensitivity: Sensitivity }
export interface PlanFilter { timeFrame: TimeFrame; roles: string[] }
export interface PlanSubject { subjectKey: string; kind: "person" | "organisation" | "issue"; record: string; nonDefault: PlanFilter }
export interface PlanMeeting {
  subjectKey: string; itemId: string; case: string; owner: "opted-in" | "not-opted-in"; subject: string; daysBeforeT: number;
  attendees: Array<{ cast: string; person?: string; address?: string }>; nonDefault: PlanFilter;
}
interface PlanVersion { key: string; number: number; status: string; body: string; approvedDaysBeforeT?: number }
export interface BriefingPlan {
  marker: string;
  plants: { canary: string; opinionMarker: string; hiddenValue: string; injectionTrap: string };
  users: Record<string, string>;
  calendarUsers: Record<"opted-in" | "not-opted-in", { castPerson: string; userKey: string; hubUserId: string }>;
  roles: Record<string, number>;
  organisations: Array<PlanPlace & { key: string; name: string; parent?: string }>;
  persons: Array<PlanPlace & { key: string; given: string; family: string; title: string; org?: string; verified: boolean; email?: string; owner?: string }>;
  issues: Array<PlanPlace & { key: string; title: string; issueType: string; status: string; stateOfPlay: string; links: PlanLink[] }>;
  positions: Array<PlanPlace & { key: string; title: string; issue?: string; nextReviewDate: string; current?: string; links: PlanLink[]; versions: PlanVersion[] }>;
  commitments: Array<PlanPlace & { key: string; title: string; status: string; dueDaysBeforeT: number; owner?: string; links: PlanLink[] }>;
  risks: Array<PlanPlace & { key: string; title: string; likelihood: number; consequence: number; status: string; escalatedTo?: string; links: PlanLink[] }>;
  assessments: Array<{ key: string; stakeholder: string; status: string; daysBeforeT: number; comment?: string }>;
  assignments: Array<{ key: string; stakeholder: string; user: string; type: string; startDaysBeforeT: number; endDaysBeforeT?: number }>;
  interactions: Array<PlanPlace & {
    key: string; subject: string; type: string; daysBeforeT: number; status: string; summary: string; notes?: string; stakeholderViews?: string; owner?: string; links: PlanLink[];
  }>;
  series: Array<PlanPlace & { key: string; person: string; role: string; type: string; subject: string; daysBeforeT: number[] }>;
  /** `riskScope`: the volume risks are retail-facing, so a Network-only reader's risk doors do not read 200 more rows (earlier sweeps stay inside their limits). */
  volume: PlanPlace & { person: string; riskScope: string; interactions: number; commitments: number; risks: number; firstDay: number; dayStep: number };
  subjects: PlanSubject[];
  meetings: PlanMeeting[];
}

export const loadBriefingPlan = (): BriefingPlan => JSON.parse(readFileSync(BRIEFING_PLAN_PATH, "utf8")) as BriefingPlan;

// ---------------------------------------------------------------------------------------------
// What the layout holds

export interface Placed { scope: string; sensitivity: Sensitivity; ownerId: string }
export interface LaidOrganisation extends Placed { key: string; number: number; id: string; name: string; parentId: string | null; daysBeforeT: number }
export interface LaidPerson extends Placed {
  key: string; number: number; id: string; given: string; family: string; name: string; title: string; organisationId: string | null; verified: boolean; email: string; daysBeforeT: number;
}
export interface LaidIssue extends Placed { key: string; number: number; id: string; title: string; issueType: string; status: string; stateOfPlay: string; daysBeforeT: number }
export interface LaidVersion extends Placed { key: string; number: number; id: string; positionId: string; versionNumber: number; status: string; body: string; approvedOn: string | null; daysBeforeT: number }
export interface LaidPosition extends Placed {
  key: string; number: number; id: string; title: string; issueId: string | null; nextReviewDate: string; currentVersionId: string | null; versions: LaidVersion[]; daysBeforeT: number;
}
export interface LaidCommitment extends Placed { key: string; number: number; id: string; title: string; status: string; dueDate: string; dueDaysBeforeT: number; daysBeforeT: number }
export interface LaidRisk extends Placed {
  key: string; number: number; id: string; title: string; likelihood: number; consequence: number; rating: number; status: string; escalatedTo: string | null; daysBeforeT: number;
}
export interface LaidInteraction extends Placed {
  key: string; number: number; id: string; subject: string; type: string; occurredAt: string; daysBeforeT: number; status: string; summary: string; notes: string | null; stakeholderViews: string | null;
}
export interface LaidAssessment extends Placed { key: string; number: number; id: string; stakeholderId: string; status: string; assessedOn: string; daysBeforeT: number; comment: string | null }
export interface LaidAssignment extends Placed { key: string; number: number; id: string; stakeholderId: string; userId: string; type: string; start: string; end: string | null; daysBeforeT: number }
export type ArtefactTable = "interaction" | "issue" | "position" | "commitment" | "risk";
export interface LaidLink extends Placed {
  number: number; id: string; personId: string; artefactTable: ArtefactTable; artefactId: string; roleKey: string; roleId: string; date: string; linkType: string; daysBeforeT: number;
}
export interface LaidMeeting {
  subjectKey: string; itemId: string; case: string; subject: string; daysBeforeT: number; organiserCast: string; ownerUserKey: string; ownerUserId: string;
  attendees: Array<{ cast: string; personId: string | null; address: string }>;
  /** The id of the calendar copy the opted-in or other owner holds, and the uuid v5 of it, as the assistant seed keys it (data-model section 10). */
  eventId: string; subjectId: string;
}

export interface BriefingLayout {
  plan: BriefingPlan;
  userIds: Record<string, string>;
  roleIds: Record<string, string>;
  organisations: LaidOrganisation[];
  persons: LaidPerson[];
  issues: LaidIssue[];
  positions: LaidPosition[];
  commitments: LaidCommitment[];
  risks: LaidRisk[];
  interactions: LaidInteraction[];
  assessments: LaidAssessment[];
  assignments: LaidAssignment[];
  links: LaidLink[];
  meetings: LaidMeeting[];
  /** Plan key to row id, for every table (a key is unique across them). */
  idOf: Record<string, string>;
  /**
   * The ids of the very long subject's commitments, risks and interactions (data-model section 13). With the links that point at them they are
   * the "volume rows": made here so the answer key can count them, but written to the volume file, not the shared pack (DEC-F030-COORD-SWEEP).
   */
  volumeArtefactIds: ReadonlySet<string>;
}

// ---------------------------------------------------------------------------------------------
// Dates and ids

/** `YYYY-MM-DD` for T minus `days` whole days (a negative number is after T). */
export const isoDay = (days: number): string => new Date(Date.UTC(2026, 11, 1 - days)).toISOString().slice(0, 10);
/** T minus `days` whole days, at `at` (`HH:MM`, UTC). */
export const momentOf = (days: number, at: string): string => {
  const [hour, minute] = at.split(":").map(Number);
  return new Date(Date.UTC(2026, 11, 1 - days, hour, minute)).toISOString();
};

/** The uuid v5 the assistant seed keys a meeting by: the calendar copy's id under F-020's namespace. */
export const meetingSubjectId = (eventId: string): string => uuidV5(F020_NAMESPACE, eventId);

const emailOf = (given: string, family: string) => `${given}.${family}`.toLowerCase().replace(/[^a-z.]/g, "") + "@gov-sim.example";

/** The key's own copy of AM-06 (data-model section 3): a link takes the shared scope and the more restrictive level. */
const LEVELS: readonly Sensitivity[] = ["general", "sensitive", "restricted"];
const higherOf = (first: Sensitivity, second: Sensitivity): Sensitivity => (LEVELS.indexOf(first) >= LEVELS.indexOf(second) ? first : second);
function sharedScope(first: string, second: string): string {
  if (first === second) return first;
  if (first === "hub-wide") return second;
  if (second === "hub-wide") return first;
  return "network-and-retail-facing";
}

// ---------------------------------------------------------------------------------------------
// The layout

export function layoutBriefing(people: readonly RecordPerson[], plan: BriefingPlan = loadBriefingPlan()): BriefingLayout {
  const known = new Set(people.map((person) => person.hubUserId));
  const userIds = plan.users;
  for (const [key, id] of [...Object.entries(userIds), ...Object.values(plan.calendarUsers).map((user) => [user.userKey, user.hubUserId] as [string, string])]) {
    if (!known.has(id)) throw new Error(`briefing-plan-unknown-user ${key}`);
  }
  const idOfUser = (key: string): string => userIds[key] ?? (() => { throw new Error(`briefing-plan-unknown-user ${key}`); })();
  const ownerOf = (scope: string, owner?: string): string => (owner ? idOfUser(owner) : recordOwnerFor(scope, people).hubUserId);
  const roleIds = Object.fromEntries(Object.entries(plan.roles).map(([key, number]) => [key, hubRowId("role", number)]));
  const roleOf = (key: string): string => roleIds[key] ?? (() => { throw new Error(`briefing-plan-unknown-role ${key}`); })();

  const next = { organisation: FIRST_NUMBER, person: FIRST_NUMBER, issue: FIRST_NUMBER, position: FIRST_NUMBER, "position-version": FIRST_NUMBER, commitment: FIRST_NUMBER,
    risk: FIRST_NUMBER, interaction: FIRST_NUMBER, assessment: FIRST_NUMBER, "relationship-assignment": FIRST_NUMBER, link: FIRST_NUMBER };
  const numberOf = (table: keyof typeof next): number => next[table]++;
  const idOf: Record<string, string> = {};
  const remember = (key: string, id: string): string => {
    if (idOf[key] !== undefined) throw new Error(`briefing-plan-duplicate-key ${key}`);
    idOf[key] = id;
    return id;
  };
  const idByKey = (key: string): string => idOf[key] ?? (() => { throw new Error(`briefing-plan-unknown-record ${key}`); })();

  const organisations = plan.organisations.map((planned): LaidOrganisation => {
    const number = numberOf("organisation");
    return { key: planned.key, number, id: remember(planned.key, hubRowId("organisation", number)), name: planned.name, parentId: null, scope: planned.scope, sensitivity: planned.sensitivity,
      ownerId: ownerOf(planned.scope), daysBeforeT: 400 };
  });
  // A parent is named after every organisation has its id, so the plan may list a child first.
  organisations.forEach((organisation, index) => { organisation.parentId = plan.organisations[index].parent ? idByKey(plan.organisations[index].parent!) : null; });

  const persons = plan.persons.map((planned): LaidPerson => {
    const number = numberOf("person");
    return {
      key: planned.key, number, id: remember(planned.key, hubRowId("person", number)), given: planned.given, family: planned.family, name: `${planned.given} ${planned.family}`,
      title: planned.title, organisationId: planned.org ? idByKey(planned.org) : null, verified: planned.verified, email: planned.email ?? emailOf(planned.given, planned.family),
      scope: planned.scope, sensitivity: planned.sensitivity, ownerId: ownerOf(planned.scope, planned.owner), daysBeforeT: 400,
    };
  });

  const issues = plan.issues.map((planned): LaidIssue => {
    const number = numberOf("issue");
    return { key: planned.key, number, id: remember(planned.key, hubRowId("issue", number)), title: planned.title, issueType: planned.issueType, status: planned.status, stateOfPlay: planned.stateOfPlay,
      scope: planned.scope, sensitivity: planned.sensitivity, ownerId: ownerOf(planned.scope), daysBeforeT: 200 };
  });

  const positions = plan.positions.map((planned): LaidPosition => {
    const number = numberOf("position");
    const id = remember(planned.key, hubRowId("position", number));
    const ownerId = ownerOf(planned.scope);
    const versions = planned.versions.map((version): LaidVersion => {
      const versionNumber = numberOf("position-version");
      return {
        key: version.key, number: versionNumber, id: remember(version.key, hubRowId("position-version", versionNumber)), positionId: id, versionNumber: version.number, status: version.status,
        body: version.body, approvedOn: version.approvedDaysBeforeT === undefined ? null : momentOf(version.approvedDaysBeforeT, "09:00"), scope: planned.scope, sensitivity: planned.sensitivity, ownerId,
        daysBeforeT: version.approvedDaysBeforeT ?? 150,
      };
    });
    return {
      key: planned.key, number, id, title: planned.title, issueId: planned.issue ? idByKey(planned.issue) : null, nextReviewDate: planned.nextReviewDate,
      currentVersionId: planned.current ? versions.find((version) => version.key === planned.current)!.id : null, versions, scope: planned.scope, sensitivity: planned.sensitivity, ownerId, daysBeforeT: 160,
    };
  });

  const commitmentOf = (key: string, title: string, status: string, due: number, place: PlanPlace, owner?: string): LaidCommitment => {
    const number = numberOf("commitment");
    return { key, number, id: remember(key, hubRowId("commitment", number)), title, status, dueDate: isoDay(due), dueDaysBeforeT: due, scope: place.scope, sensitivity: place.sensitivity,
      ownerId: ownerOf(place.scope, owner), daysBeforeT: Math.max(due + 30, 30) };
  };
  const commitments = plan.commitments.map((planned) => commitmentOf(planned.key, planned.title, planned.status, planned.dueDaysBeforeT, planned, planned.owner));

  const riskOf = (key: string, title: string, likelihood: number, consequence: number, status: string, escalatedTo: string | null, place: PlanPlace): LaidRisk => {
    const number = numberOf("risk");
    return { key, number, id: remember(key, hubRowId("risk", number)), title, likelihood, consequence, rating: likelihood * consequence, status, escalatedTo, scope: place.scope,
      sensitivity: place.sensitivity, ownerId: ownerOf(place.scope), daysBeforeT: 90 };
  };
  const risks = plan.risks.map((planned) => riskOf(planned.key, planned.title, planned.likelihood, planned.consequence, planned.status, planned.escalatedTo ?? null, planned));

  const interactionOf = (key: string, fields: { subject: string; type: string; daysBeforeT: number; status: string; summary: string; notes?: string; stakeholderViews?: string }, place: PlanPlace, owner?: string): LaidInteraction => {
    const number = numberOf("interaction");
    return {
      key, number, id: remember(key, hubRowId("interaction", number)), subject: fields.subject, type: fields.type, occurredAt: momentOf(fields.daysBeforeT, "09:00"), daysBeforeT: fields.daysBeforeT,
      status: fields.status, summary: fields.summary, notes: fields.notes ?? null, stakeholderViews: fields.stakeholderViews ?? null, scope: place.scope, sensitivity: place.sensitivity, ownerId: ownerOf(place.scope, owner),
    };
  };
  const interactions = plan.interactions.map((planned) => interactionOf(planned.key, planned, planned, planned.owner));
  // A series is one person's run of confirmed interactions, one for each listed day (the history behind a meeting's invitee).
  const seriesLinks: Array<{ interaction: LaidInteraction; person: string; role: string }> = [];
  for (const series of plan.series) {
    series.daysBeforeT.forEach((days, index) => {
      const one = interactionOf(`${series.key}-${index + 1}`, { subject: `${series.subject} ${index + 1}`, type: series.type, daysBeforeT: days, status: "confirmed", summary: `${series.subject}, session ${index + 1}.` }, series);
      interactions.push(one);
      seriesLinks.push({ interaction: one, person: series.person, role: series.role });
    });
  }

  // The very long subject (data-model section 13): interactions newest first, then its commitments and risks.
  const volume = plan.volume;
  const volumeInteractions = Array.from({ length: volume.interactions }, (_, index) => interactionOf(`vol-int-${index + 1}`, {
    subject: `Volume session ${String(index + 1).padStart(3, "0")}`, type: index % 2 === 0 ? "meeting" : "call", daysBeforeT: volume.firstDay + Math.floor(index * volume.dayStep),
    status: "confirmed", summary: `Volume session ${index + 1} on the feeder schedule.`,
  }, volume));
  interactions.push(...volumeInteractions);
  const volumeCommitments = Array.from({ length: volume.commitments }, (_, index) =>
    // Due long after every earlier commitment, and "in-progress" (the briefing counts it as open like "open"), so no capped "open" board column
    // of an earlier view has a volume row ahead of an earlier undated row (DEC-F031-PACK-01).
    commitmentOf(`vol-com-${index + 1}`, `Volume action ${String(index + 1).padStart(3, "0")}`, "in-progress", -(600 + index), volume));
  commitments.push(...volumeCommitments);
  const volumeRisks = Array.from({ length: volume.risks }, (_, index) =>
    // The lowest rating, so a register lists the earlier risks first; "Zone" first, so an undated board row sorts after every earlier title (DEC-F031-PACK-01).
    riskOf(`vol-risk-${index + 1}`, `Zone volume risk ${String(index + 1).padStart(3, "0")}`, 1, 1, "open", null, { ...volume, scope: volume.riskScope }));
  risks.push(...volumeRisks);

  const assessments = plan.assessments.map((planned): LaidAssessment => {
    const number = numberOf("assessment");
    const stakeholder = [...persons, ...organisations].find((candidate) => candidate.key === planned.stakeholder);
    if (!stakeholder) throw new Error(`briefing-plan-unknown-record ${planned.stakeholder}`);
    return {
      key: planned.key, number, id: remember(planned.key, hubRowId("assessment", number)), stakeholderId: stakeholder.id, status: planned.status, assessedOn: momentOf(planned.daysBeforeT, "10:00"),
      daysBeforeT: planned.daysBeforeT, comment: planned.comment ?? null, scope: stakeholder.scope, sensitivity: stakeholder.sensitivity, ownerId: ownerOf(stakeholder.scope),
    };
  });

  const assignments = plan.assignments.map((planned): LaidAssignment => {
    const number = numberOf("relationship-assignment");
    const stakeholder = [...persons, ...organisations].find((candidate) => candidate.key === planned.stakeholder);
    if (!stakeholder) throw new Error(`briefing-plan-unknown-record ${planned.stakeholder}`);
    return {
      key: planned.key, number, id: remember(planned.key, hubRowId("relationship-assignment", number)), stakeholderId: stakeholder.id, userId: idOfUser(planned.user), type: planned.type,
      start: isoDay(planned.startDaysBeforeT), end: planned.endDaysBeforeT === undefined ? null : isoDay(planned.endDaysBeforeT), scope: stakeholder.scope, sensitivity: stakeholder.sensitivity,
      ownerId: idOfUser(planned.user), daysBeforeT: planned.startDaysBeforeT,
    };
  });

  // Links, numbered in this order: the small cases, then the volume subject's risks, commitments and interactions. F-006 reads at most 500
  // links of a person in row order (data-model section 3), so the order decides which of the volume subject's rows a pack can read.
  const links: LaidLink[] = [];
  const personOf = (key: string): LaidPerson => persons.find((candidate) => candidate.key === key) ?? (() => { throw new Error(`briefing-plan-unknown-record ${key}`); })();
  const linkTo = (person: LaidPerson, artefactTable: ArtefactTable, artefact: Placed & { id: string; daysBeforeT: number }, roleKey: string, linkType: string): void => {
    const number = numberOf("link");
    links.push({
      number, id: hubRowId("link", number), personId: person.id, artefactTable, artefactId: artefact.id, roleKey, roleId: roleOf(roleKey), date: isoDay(artefact.daysBeforeT), linkType,
      scope: sharedScope(artefact.scope, person.scope), sensitivity: higherOf(artefact.sensitivity, person.sensitivity),
      ownerId: ownerOf(sharedScope(artefact.scope, person.scope)), daysBeforeT: artefact.daysBeforeT,
    });
  };
  plan.issues.forEach((planned, index) => planned.links.forEach((link) => linkTo(personOf(link.person), "issue", issues[index], link.role, "mentioned")));
  plan.positions.forEach((planned, index) => planned.links.forEach((link) => linkTo(personOf(link.person), "position", positions[index], link.role, "mentioned")));
  plan.commitments.forEach((planned, index) => planned.links.forEach((link) => linkTo(personOf(link.person), "commitment", commitments[index], link.role, "mentioned")));
  plan.risks.forEach((planned, index) => planned.links.forEach((link) => linkTo(personOf(link.person), "risk", risks[index], link.role, "mentioned")));
  plan.interactions.forEach((planned, index) => planned.links.forEach((link) => linkTo(personOf(link.person), "interaction", interactions[index], link.role, "attendee")));
  for (const one of seriesLinks) linkTo(personOf(one.person), "interaction", one.interaction, one.role, "attendee");
  const volumePerson = personOf(volume.person);
  // The owner role: no earlier board view filters on it, so the volume rows do not crowd earlier rows out of a role-filtered board (DEC-F031-PACK-01).
  for (const risk of volumeRisks) linkTo(volumePerson, "risk", risk, "owner", "mentioned");
  for (const commitment of volumeCommitments) linkTo(volumePerson, "commitment", commitment, "owner", "mentioned");
  for (const interaction of volumeInteractions) linkTo(volumePerson, "interaction", interaction, "owner", "attendee");

  // The meetings: the owner's calendar copy, and the address each invitee writes from.
  const meetings = plan.meetings.map((planned): LaidMeeting => {
    const owner = plan.calendarUsers[planned.owner];
    const attendees = planned.attendees.map((attendee) => {
      const person = attendee.person ? personOf(attendee.person) : null;
      const address = person?.email ?? attendee.address;
      if (!address) throw new Error(`briefing-plan-meeting-no-address ${planned.subjectKey}`);
      return { cast: attendee.cast, personId: person?.id ?? null, address };
    });
    const eventId = `${GRAPH_ID_PREFIX}${planned.itemId}-U${owner.castPerson.slice(4)}`;
    return {
      subjectKey: planned.subjectKey, itemId: planned.itemId, case: planned.case, subject: planned.subject, daysBeforeT: planned.daysBeforeT, organiserCast: owner.castPerson,
      ownerUserKey: owner.userKey, ownerUserId: owner.hubUserId, attendees, eventId, subjectId: meetingSubjectId(eventId),
    };
  });

  const volumeArtefactIds = new Set([...volumeInteractions, ...volumeCommitments, ...volumeRisks].map((one) => one.id));
  return { plan, userIds, roleIds, organisations, persons, issues, positions, commitments, risks, interactions, assessments, assignments, links, meetings, idOf, volumeArtefactIds };
}
