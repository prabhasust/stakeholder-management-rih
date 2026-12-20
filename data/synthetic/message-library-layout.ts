// F-022 T021, T022 (FR-030): data/synthetic/config/message-library-plan.json resolved to concrete rows: which seeded user
// is the owner, author or approver of each issue and position, which ids every row has, who may see each version, and
// the dates. The item generator writes these rows to the records seed (SYS-006) and the answer key works out its
// expectations from the same layout, so neither reads the other.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { hubDaysBeforeT, hubRowId } from "./hub-records";
import { RETIRED_ROLE_ID } from "./register-items";
import { userFitting, type Profile } from "./risk-layout";
import type { SeededHubUserEntry } from "./seeded-users";
import type { Sensitivity } from "./types";

export const MESSAGE_LIBRARY_PLAN_PATH = "data/synthetic/config/message-library-plan.json";

export type IssueType = "issue" | "opportunity" | "sensitivity" | "emerging-topic";
export type PositionType = "position-statement" | "key-message" | "template" | "question-handling-note";
export type PositionStatus = "never-approved" | "approved" | "retired";
export type VersionStatus = "draft" | "in-review" | "approved" | "discarded";

interface PlannedLink { person: number; role: string }
interface PlannedVersion {
  number: number; status: VersionStatus; body: string; authors: string[];
  approvedBy?: string; approvedDaysBeforeT?: number; submittedBy?: string; submittedDaysBeforeT?: number; submissionNumber?: number;
  returnComment?: string; returnedBy?: string; returnedDaysBeforeT?: number; discardedBy?: string; discardedDaysBeforeT?: number;
  /** The title this version proposes, when it is not the position row's own title (a never-approved position's row keeps the title it was created with). */
  proposedTitle?: string;
}
interface PlannedPosition {
  caseId: string; frCase: number; title: string; positionType: PositionType; issue?: string; scope: string; sensitivity: Sensitivity;
  status: PositionStatus; owner: string; approver?: string; currentVersion?: number; nextReviewDaysFromT?: number;
  retiredBy?: string; retiredDaysBeforeT?: number; links: PlannedLink[]; versions: PlannedVersion[];
}
interface PlannedIssue {
  caseId: string; frCase: number; title: string; issueType: IssueType; scope: string; sensitivity: Sensitivity; status: "open" | "closed";
  owner: string; stateOfPlay: string; links: PlannedLink[]; interactions: string[];
}
interface PlannedInteraction {
  key: string; subject: string; scope: string; sensitivity: Sensitivity; owner: string; daysBeforeT: number; attendees: PlannedLink[];
}
export interface MessageLibraryPlan {
  marker: string;
  safetyRule: { id: string; decisionWords: string[]; priceUnits: string[]; markers: string[] };
  canaryPhrase: string;
  injectionTrap: { trapId: string; text: string };
  assistantQuestions: Array<{ id: string; question: string; phrase: string; source: string }>;
  personPlacements: Record<string, [string, Sensitivity]>;
  review: { reviewer: string; decisionId: string; status: "pending" | "approved"; note: string };
  testUserProfiles: Record<string, Profile>;
  interactions: PlannedInteraction[];
  issues: PlannedIssue[];
  positions: PlannedPosition[];
  testInputs: Array<{ caseId: string; frCase: number; inputRef: string; note: string }>;
  tamperRoles: string[];
}

export const loadMessageLibraryPlan = (): MessageLibraryPlan => JSON.parse(readFileSync(MESSAGE_LIBRARY_PLAN_PATH, "utf8")) as MessageLibraryPlan;

export interface LaidLink { number: number; id: string; personId: string; roleId: string; scope: string; sensitivity: Sensitivity }
export interface LaidInteraction {
  key: string; number: number; id: string; subject: string; scope: string; sensitivity: Sensitivity; ownerId: string; daysBeforeT: number; links: LaidLink[];
}
export interface LaidRelation { number: number; id: string; issueId: string; interactionId: string; scope: string; sensitivity: Sensitivity }
export interface LaidIssue {
  caseId: string; frCase: number; number: number; id: string; title: string; issueType: IssueType; scope: string; sensitivity: Sensitivity;
  status: "open" | "closed"; ownerId: string; stateOfPlay: string; links: LaidLink[]; relations: LaidRelation[];
}
export interface LaidVersion {
  number: number; rowNumber: number; id: string; status: VersionStatus; body: string; title: string; type: PositionType; issueId: string | null;
  authorIds: string[]; audience: string[]; locked: boolean; submissionNumber: number; fingerprint: string | null;
  submittedById: string | null; submittedDaysBeforeT: number | null; approvedById: string | null; approvedDaysBeforeT: number | null;
  returnComment: string | null; returnedById: string | null; returnedDaysBeforeT: number | null;
  discardedById: string | null; discardedDaysBeforeT: number | null;
}
export interface LaidPosition {
  caseId: string; frCase: number; number: number; id: string; title: string; positionType: PositionType; issueId: string | null; scope: string;
  sensitivity: Sensitivity; status: PositionStatus; ownerId: string; approverId: string | null; currentVersionId: string | null;
  nextReviewDaysFromT: number | null; retiredById: string | null; retiredDaysBeforeT: number | null; audience: string[];
  versions: LaidVersion[]; links: LaidLink[];
}
export interface MessageLibraryLayout {
  plan: MessageLibraryPlan;
  userIds: Record<string, string>;
  interactions: LaidInteraction[];
  issues: LaidIssue[];
  positions: LaidPosition[];
}

/** F-022's rows are numbered from 60001, clear of every earlier feature's rows (the role lens volume starts at 50001). */
const FIRST = 60001;
const LEVELS: readonly Sensitivity[] = ["general", "sensitive", "restricted"];
const higherOf = (first: Sensitivity, second: Sensitivity) => (LEVELS.indexOf(first) >= LEVELS.indexOf(second) ? first : second);
// The stakeholder roles are rows 1 to 4 of hub-records.ts and the client role is row 5 (as risk-layout.ts).
const ROLE_NUMBER: Record<string, number> = { Owner: 1, "Policy setter": 2, Regulator: 3, "Customer / developer": 4, Distributor: 5 };

/** The hub's own internal person of each team scope (hub-records.ts INTERNAL_PERSON_NUMBER), and the client role is row 5. */
const INTERNAL_PERSON: Record<string, number> = { network: 7, "retail-facing": 8 };

const unique = (ids: string[]) => [...new Set(ids)];

/** The same recipe the records mock uses to fingerprint a submitted version (mocks/record-store/position-action-call.ts). */
export function fingerprintOfVersion(content: { body: string; title: string; type: string; issueId: string | null }): string {
  return createHash("sha256").update(JSON.stringify({ body: content.body, proposedTitle: content.title, proposedType: content.type, proposedIssue: content.issueId })).digest("hex");
}

/** Who sees a version (data-model section 4): a Draft its owner and authors; In review also the named approver. The store sets this; the pack copies the rule. */
export function audienceOfVersion(status: VersionStatus, ownerId: string, authorIds: string[], approverId: string | null): string[] {
  if (status === "draft") return unique([ownerId, ...authorIds]);
  if (status === "in-review") return unique([ownerId, ...authorIds, ...(approverId ? [approverId] : [])]);
  return [];
}

export function layoutMessageLibrary(users: readonly SeededHubUserEntry[], plan: MessageLibraryPlan = loadMessageLibraryPlan()): MessageLibraryLayout {
  const userIds = Object.fromEntries(Object.entries(plan.testUserProfiles).map(([name, profile]) => [name, userFitting(profile, users, name).hubUserId]));
  const roleIdOf = (name: string) => (name === "retired" ? RETIRED_ROLE_ID : hubRowId("role", ROLE_NUMBER[name]));
  const placementOfPerson = (person: number): { scope: string; sensitivity: Sensitivity } => {
    const placement = plan.personPlacements[String(person)];
    if (!placement) throw new Error(`message-library-plan-no-person-placement ${person}`);
    return { scope: placement[0], sensitivity: placement[1] };
  };
  let nextLink = FIRST;
  /** A link is as strict as both its ends (RS-03). */
  const linkOf = (link: PlannedLink, record: { scope: string; sensitivity: Sensitivity }): LaidLink => {
    const person = placementOfPerson(link.person);
    const number = nextLink++;
    return {
      number, id: hubRowId("link", number), personId: hubRowId("person", link.person), roleId: roleIdOf(link.role),
      scope: person.scope === record.scope ? record.scope : "network-and-retail-facing", sensitivity: higherOf(person.sensitivity, record.sensitivity),
    };
  };

  const interactions = plan.interactions.map((planned, index): LaidInteraction => ({
    key: planned.key, number: FIRST + index, id: hubRowId("interaction", FIRST + index), subject: planned.subject, scope: planned.scope,
    sensitivity: planned.sensitivity, ownerId: userIds[planned.owner], daysBeforeT: planned.daysBeforeT,
    // Every confirmed interaction has one internal person with the client role (F-016 FS-DM-02); the hub's own rows 7 and 8 are those people.
    links: [...planned.attendees, { person: INTERNAL_PERSON[planned.scope], role: "Distributor" }].map((attendee) => linkOf(attendee, planned)),
  }));

  let nextRelation = FIRST;
  const issues = plan.issues.map((planned, index): LaidIssue => {
    const number = FIRST + index;
    const stateOfPlay = planned.stateOfPlay.replace("{canary}", plan.canaryPhrase).replace("{trap}", plan.injectionTrap.text);
    const relations = planned.interactions.map((key): LaidRelation => {
      const interaction = interactions.find((candidate) => candidate.key === key);
      if (!interaction) throw new Error(`message-library-plan-no-interaction ${key}`);
      const shared = planned.scope === interaction.scope ? planned.scope : "network-and-retail-facing";
      const relationNumber = nextRelation++;
      return {
        number: relationNumber, id: hubRowId("issue-interaction", relationNumber), issueId: hubRowId("issue", number), interactionId: interaction.id,
        scope: shared, sensitivity: higherOf(planned.sensitivity, interaction.sensitivity),
      };
    });
    return {
      caseId: planned.caseId, frCase: planned.frCase, number, id: hubRowId("issue", number), title: planned.title, issueType: planned.issueType, scope: planned.scope,
      sensitivity: planned.sensitivity, status: planned.status, ownerId: userIds[planned.owner], stateOfPlay,
      links: planned.links.map((link) => linkOf(link, planned)), relations,
    };
  });

  let nextVersion = FIRST;
  const positions = plan.positions.map((planned, index): LaidPosition => {
    const number = FIRST + index;
    const id = hubRowId("position", number);
    const ownerId = userIds[planned.owner];
    const approverId = planned.approver ? userIds[planned.approver] : null;
    const issueId = planned.issue ? issues.find((issue) => issue.caseId === planned.issue)!.id : null;
    const versions = planned.versions.map((version): LaidVersion => {
      const body = version.body.replace("{canary}", plan.canaryPhrase).replace("{trap}", plan.injectionTrap.text);
      const authorIds = version.authors.map((name) => userIds[name]);
      const rowNumber = nextVersion++;
      const title = version.proposedTitle ?? planned.title;
      const content = { body, title, type: planned.positionType, issueId };
      return {
        number: version.number, rowNumber, id: hubRowId("position-version", rowNumber), status: version.status, body, title, type: planned.positionType,
        issueId, authorIds, audience: audienceOfVersion(version.status, ownerId, authorIds, approverId), locked: version.status === "approved",
        submissionNumber: version.status === "in-review" ? 1 : version.submissionNumber ?? (version.status === "approved" ? 1 : 0),
        fingerprint: version.status === "in-review" ? fingerprintOfVersion(content) : null,
        submittedById: version.submittedBy ? userIds[version.submittedBy] : null, submittedDaysBeforeT: version.submittedDaysBeforeT ?? null,
        approvedById: version.approvedBy ? userIds[version.approvedBy] : null, approvedDaysBeforeT: version.approvedDaysBeforeT ?? null,
        returnComment: version.returnComment ?? null, returnedById: version.returnedBy ? userIds[version.returnedBy] : null, returnedDaysBeforeT: version.returnedDaysBeforeT ?? null,
        discardedById: version.discardedBy ? userIds[version.discardedBy] : null, discardedDaysBeforeT: version.discardedDaysBeforeT ?? null,
      };
    });
    const open = versions.find((version) => version.status === "draft" || version.status === "in-review");
    // Only a never-approved position has an audience: the open version's, or every author of any version when all are discarded (FR-014).
    const audience = planned.status !== "never-approved" ? [] : open ? open.audience : unique([ownerId, ...versions.flatMap((version) => version.authorIds)]);
    const current = planned.currentVersion === undefined ? null : versions.find((version) => version.number === planned.currentVersion)!.id;
    return {
      caseId: planned.caseId, frCase: planned.frCase, number, id, title: planned.title, positionType: planned.positionType, issueId, scope: planned.scope,
      sensitivity: planned.sensitivity, status: planned.status, ownerId, approverId, currentVersionId: current, nextReviewDaysFromT: planned.nextReviewDaysFromT ?? null,
      retiredById: planned.retiredBy ? userIds[planned.retiredBy] : null, retiredDaysBeforeT: planned.retiredDaysBeforeT ?? null,
      audience, versions, links: planned.links.map((link) => linkOf(link, planned)),
    };
  });

  return { plan, userIds, interactions, issues, positions };
}

/** A date offset from T as a calendar date (positive days are in the past). */
export const dateOfOffset = (daysBeforeT: number): string => hubDaysBeforeT(daysBeforeT).slice(0, 10);
