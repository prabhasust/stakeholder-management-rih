// F-030 T010 (FR-027, FR-030; SYN-KEY-01, SYN-KEY-04, SYN-KEY-06): the briefing answer key. For each briefing subject, each test
// user and each filter case (the default and the subject's non-default case): the sections, with each line's template and sources,
// the sections that say "None recorded", the Relationship history reading for each cause of FR-037, the notices, whether
// export is allowed, the log ids that must be absent (N1), the access-log ids, and the assistant lines the seed holds.
// It is worked out from the plan's layout (briefing-layout.ts) under the key's own reading of F-006's rule
// (access-answer-key.ts) and of data-model.md sections 3 to 5, never from the hub's code, so a defect in the hub cannot hide
// itself. Written before the items. Test-only: never loaded by the hub or a mock (FR-027).
import { userMayAct, userSeesRecord } from "./access-answer-key";
import {
  isoDay, type ArtefactTable, type BriefingLayout, type LaidAssessment, type LaidCommitment, type LaidInteraction, type LaidIssue, type LaidLink, type LaidMeeting,
  type LaidOrganisation, type LaidPerson, type LaidPosition, type LaidRisk, type PlanFilter, type Placed, type TimeFrame,
} from "./briefing-layout";
import type { SeededHubUserEntry } from "./seeded-users";
import type { Sensitivity } from "./types";

export const SECTION_IDS = [
  "relationship-history", "key-contacts", "current-issues", "risks", "approved-positions", "open-commitments", "recent-interactions", "points-to-note",
] as const;
type SectionId = (typeof SECTION_IDS)[number];

export interface KeyLine { templateId: string; kind: "from-records"; sourceIds: string[]; marker?: "unverified"; pointKind?: string }
export interface KeySection { id: SectionId; noneRecorded: boolean; notShown: number; lines: KeyLine[] }
export interface HistoryReading {
  applies: boolean;
  first: { id: string; date: string; type: string } | null;
  latest: { id: string; date: string; type: string } | null;
  countsByType: Record<string, number>;
  sourceIds: string[];
}
export interface AssistantLine { lineType: "relationship-summary" | "insight"; text: string; citations: string[] }
export interface KeyEntry {
  subjectKey: string; subjectKind: string; subjectId: string; userKey: string; hubUserId: string; filterCase: "default" | "non-default"; timeFrame: TimeFrame; roleIds: string[];
  access: "ok" | "forbidden" | "not_found" | "not-opted-in" | "no-match";
  backend: "SYS-006";
  sections: KeySection[];
  aiOffered: boolean;
  relationshipHistory: { source: "ai" | "from-records"; fromRecordsByCause: Record<"executive" | "ai-off" | "mode-off" | "assistant-down" | "log-rule", HistoryReading> };
  notices: string[];
  /** The notices while the interim gate is shut (DEC-F030-03): an AI user is told that suggestions are not available. */
  interimNotices: string[];
  export: "allowed" | "refused";
  /** Source ids that no AI log entry may hold: a candidate that is more restricted than the subject (N1). */
  aiLogIdsAbsent: string[];
  accessLogIds: string[];
  assistantLines: AssistantLine[];
}
export interface BriefingAnswerKey {
  packVersion: string;
  calendarAnchorT: string;
  counts: { subjects: number; entries: number; readable: number };
  subjects: Array<{ subjectKey: string; subjectKind: string; subjectId: string }>;
  entries: KeyEntry[];
}
/** One entry of `sys-009.briefingLines[]` (assistant-seed.schema.json `briefingEntry`). */
export interface BriefingSeedEntry {
  subjectKey: string; subjectKind: string; subjectId: string; userAlias: string; timeFrame: TimeFrame; roleIds: string[]; lines: AssistantLine[];
}

/**
 * The assistant seed's briefing lines, built from the answer key (FR-028): one entry for each subject, user who is offered AI
 * lines and filter case that has lines. None for a user who is not offered them (Satoshi, Thuy), so the mock answers `no_lines`.
 */
export function briefingSeedLinesOf(key: BriefingAnswerKey): BriefingSeedEntry[] {
  return key.entries.filter((entry) => entry.access === "ok" && entry.aiOffered && entry.assistantLines.length > 0).map((entry) => ({
    subjectKey: entry.subjectKey, subjectKind: entry.subjectKind, subjectId: entry.subjectId, userAlias: entry.userKey, timeFrame: entry.timeFrame, roleIds: entry.roleIds, lines: entry.assistantLines,
  }));
}

export interface BriefingAnswerKeyInputs {
  packVersion: string;
  calendarAnchorT: string;
  layout: BriefingLayout;
  /** Every seeded hub user: the five test users and the two calendar owners are found in it by id. */
  users: readonly SeededHubUserEntry[];
}

// ---------------------------------------------------------------------------------------------
// The key's own reading of the rules

const TODAY_DAYS = 0;
const FRAME_DAYS: Record<TimeFrame, number> = { "last-6-weeks": 42, "last-3-months": 91, "last-6-months": 182, "last-12-months": 365, "last-24-months": 730 };
/** Data-model section 3: the per-section caps (sum 160), the per-person read caps. */
const SECTION_CAPS: Record<SectionId, number> = {
  "relationship-history": 6, "key-contacts": 20, "current-issues": 15, "risks": 15, "approved-positions": 15, "open-commitments": 20, "recent-interactions": 45, "points-to-note": 24,
};
const LINKS_READ_CAP = 500;
const INTERACTIONS_READ_CAP = 400;
const CITATION_CAP = 10;
const AI_LINE_CAP = 8;
const LEVELS: readonly Sensitivity[] = ["general", "sensitive", "restricted"];

const byText = (first: string, second: string) => (first < second ? -1 : first > second ? 1 : 0);
const entitySetOf: Record<string, string> = {
  person: "contacts", organisation: "accounts", issue: "srih_issues", position: "srih_positions", "position-version": "srih_positionversions", commitment: "srih_commitments",
  risk: "srih_risks", interaction: "srih_interactions", assessment: "srih_assessments", assignment: "srih_relationshipassignments", link: "srih_links",
};

/** The key's own copy of CR-F030-03 (N1): the source is no more restricted than the target (same scope or the joint scope over a team scope, at an equal or lower level). */
function isNoMoreRestricted(source: Placed, target: Placed): boolean {
  const sourceLevel = LEVELS.indexOf(source.sensitivity);
  const targetLevel = LEVELS.indexOf(target.sensitivity);
  const scopeAllows = source.scope === target.scope || (target.scope === "network-and-retail-facing" && (source.scope === "network" || source.scope === "retail-facing"));
  return scopeAllows && sourceLevel <= targetLevel;
}

const isRingFenced = (place: Placed) => place.scope === "retail-facing" || place.scope === "network-and-retail-facing";
const dateOf = (instant: string) => instant.slice(0, 10);

type Table = ArtefactTable | "person" | "organisation" | "position-version" | "assessment" | "assignment" | "link";
/** Whether a commitment, open, is past its due date today (T): a due date before T is a day count above zero. */
const isOverdue = (commitment: LaidCommitment) => commitment.dueDaysBeforeT > TODAY_DAYS;

export function createBriefingAnswerKey(inputs: BriefingAnswerKeyInputs): BriefingAnswerKey {
  const { layout } = inputs;
  const { plan } = layout;
  const usersById = new Map(inputs.users.map((user) => [user.hubUserId, user]));
  const userOf = (hubUserId: string): SeededHubUserEntry => usersById.get(hubUserId) ?? (() => { throw new Error(`briefing-key-unknown-user ${hubUserId}`); })();

  // ---------------------------------------------------------------------------------------------
  // The world, by id

  const people = new Map<string, LaidPerson>(layout.persons.map((one) => [one.id, one]));
  const organisations = new Map<string, LaidOrganisation>(layout.organisations.map((one) => [one.id, one]));
  const issues = new Map<string, LaidIssue>(layout.issues.map((one) => [one.id, one]));
  const positions = new Map<string, LaidPosition>(layout.positions.map((one) => [one.id, one]));
  const commitments = new Map<string, LaidCommitment>(layout.commitments.map((one) => [one.id, one]));
  const risks = new Map<string, LaidRisk>(layout.risks.map((one) => [one.id, one]));
  const interactions = new Map<string, LaidInteraction>(layout.interactions.map((one) => [one.id, one]));
  const versionOwner = new Map(layout.positions.flatMap((position) => position.versions.map((version) => [version.id, version] as const)));
  const assignmentsOfStakeholder = (id: string) => layout.assignments.filter((one) => one.stakeholderId === id);
  const assessmentsOf = (id: string): LaidAssessment[] => layout.assessments.filter((one) => one.stakeholderId === id);
  const linksByArtefact = new Map<string, LaidLink[]>();
  for (const link of layout.links) linksByArtefact.set(link.artefactId, [...(linksByArtefact.get(link.artefactId) ?? []), link]);
  const linksByPerson = new Map<string, LaidLink[]>();
  for (const link of layout.links) linksByPerson.set(link.personId, [...(linksByPerson.get(link.personId) ?? []), link]);

  const placeOf = (table: ArtefactTable, id: string): (Placed & { id: string }) | undefined =>
    ({ interaction: interactions, issue: issues, position: positions, commitment: commitments, risk: risks } as Record<ArtefactTable, Map<string, Placed & { id: string }>>)[table].get(id);

  // ---------------------------------------------------------------------------------------------
  // One reader: what a user may open, and the reads of one pack

  function readerOf(user: SeededHubUserEntry) {
    const seesRow = (table: Table, place: Placed): boolean => userSeesRecord(user, entitySetOf[table], place.scope, place.sensitivity);
    /** A draft interaction is its owner's alone (F-016 CR-F016-02 A); every other interaction follows the ordinary rule. */
    const seesInteraction = (one: LaidInteraction): boolean => seesRow("interaction", one) && (one.status !== "draft" || one.ownerId === user.hubUserId);
    const seesLink = (link: LaidLink): boolean => {
      if (!seesRow("link", link)) return false;
      if (link.artefactTable !== "interaction") return true;
      return seesInteraction(interactions.get(link.artefactId)!);
    };
    const artefactVisible = (table: ArtefactTable, id: string): boolean => {
      if (table === "interaction") return seesInteraction(interactions.get(id)!);
      const place = placeOf(table, id);
      return place !== undefined && seesRow(table, place);
    };
    /** The links of one person the user may open, at most 500 in row order (data-model section 3), each to an artefact the user may open. */
    const linksOf = (personId: string): LaidLink[] => (linksByPerson.get(personId) ?? []).filter((link) => seesLink(link) && artefactVisible(link.artefactTable, link.artefactId)).sort((first, second) => first.number - second.number).slice(0, LINKS_READ_CAP);
    const linksOfArtefact = (id: string): LaidLink[] => (linksByArtefact.get(id) ?? []).filter((link) => seesLink(link)).sort((first, second) => first.number - second.number);
    const personVisible = (id: string): LaidPerson | undefined => { const one = people.get(id); return one && seesRow("person", one) ? one : undefined; };
    return { user, seesRow, seesInteraction, linksOf, linksOfArtefact, personVisible, artefactVisible };
  }
  type Reader = ReturnType<typeof readerOf>;

  // ---------------------------------------------------------------------------------------------
  // The sections of one pack

  interface Subject { subjectKey: string; kind: "person" | "organisation" | "issue" | "meeting"; subjectId: string; place: Placed; personIds: string[]; rootId: string; matched?: number; invited?: number }

  function packOf(reader: Reader, subject: Subject, frame: PlanFilter) {
    const roleIds = frame.roles.map((role) => layout.roleIds[role]).sort(byText);
    const days = FRAME_DAYS[frame.timeFrame];
    const roleOk = (links: readonly LaidLink[]) => roleIds.length === 0 || links.some((link) => roleIds.includes(link.roleId));
    const stakeholderPersons = subject.personIds;

    // Interactions: confirmed, in the time frame, with a link from the subject, a chosen role on any of their links, newest first.
    const readInteractions = (): LaidInteraction[] => {
      const found = new Map<string, LaidInteraction>();
      for (const personId of stakeholderPersons) {
        for (const link of reader.linksOf(personId)) {
          if (link.artefactTable !== "interaction") continue;
          const one = interactions.get(link.artefactId)!;
          if (one.status !== "confirmed" || one.daysBeforeT > days || one.daysBeforeT < TODAY_DAYS) continue;
          if (!roleOk(reader.linksOfArtefact(one.id))) continue;
          found.set(one.id, one);
        }
      }
      return [...found.values()].sort((first, second) => byText(second.occurredAt, first.occurredAt) || byText(first.id, second.id)).slice(0, INTERACTIONS_READ_CAP);
    };
    const inFrame = subject.kind === "person" || subject.kind === "meeting" ? readInteractions() : [];

    const sections = new Map<SectionId, KeyLine[]>(SECTION_IDS.map((id) => [id, []]));
    const history = sections.get("relationship-history")!;
    const countsByType: Record<string, number> = {};
    for (const one of inFrame) countsByType[one.type] = (countsByType[one.type] ?? 0) + 1;
    const oldest = inFrame[inFrame.length - 1];
    const newest = inFrame[0];
    if (inFrame.length > 0) {
      history.push({ templateId: "HISTORY-FIRST", kind: "from-records", sourceIds: [oldest.id] });
      history.push({ templateId: "HISTORY-LATEST", kind: "from-records", sourceIds: [newest.id] });
      for (const type of Object.keys(countsByType).sort(byText)) {
        history.push({ templateId: "HISTORY-COUNT", kind: "from-records", sourceIds: inFrame.filter((one) => one.type === type).slice(0, CITATION_CAP).map((one) => one.id) });
      }
    }

    // Key contacts. A person's roles come from the links the user may open; with a role filter a contact is kept only when a link carries a chosen role.
    const keyContactLine = (person: LaidPerson): KeyLine | undefined => {
      const links = reader.linksOf(person.id);
      if (roleIds.length > 0 && !links.some((link) => roleIds.includes(link.roleId))) return undefined;
      // Newest first, then the first link of each role: a Map built from the list would keep the oldest link of a role instead.
      const newestFirst = [...links].sort((first, second) => byText(second.date, first.date) || second.number - first.number);
      const newestPerRole = newestFirst.filter((link, at) => newestFirst.findIndex((other) => other.roleId === link.roleId) === at);
      return { templateId: "KC-PERSON", kind: "from-records", sourceIds: [person.id, ...newestPerRole.slice(0, CITATION_CAP - 1).map((link) => link.id)], ...(person.verified ? {} : { marker: "unverified" as const }) };
    };
    const ownerLines = (stakeholderId: string): KeyLine[] => assignmentsOfStakeholder(stakeholderId)
      .filter((one) => one.end === null && reader.seesRow("assignment", one)).sort((first, second) => byText(first.type, second.type) || byText(first.id, second.id))
      .map((one) => ({ templateId: "KC-OWNER", kind: "from-records" as const, sourceIds: [one.id] }));
    const contacts = sections.get("key-contacts")!;
    const contactPeople: LaidPerson[] = [];
    if (subject.kind === "person" || subject.kind === "meeting") {
      for (const personId of stakeholderPersons) { const person = reader.personVisible(personId); if (person) contactPeople.push(person); }
    } else if (subject.kind === "organisation") {
      contactPeople.push(...layout.persons.filter((person) => person.organisationId === subject.rootId && reader.seesRow("person", person)));
    } else {
      const ids = new Set(reader.linksOfArtefact(subject.rootId).map((link) => link.personId));
      contactPeople.push(...[...ids].flatMap((id) => reader.personVisible(id) ?? []));
    }
    for (const person of contactPeople.sort((first, second) => byText(first.name, second.name) || byText(first.id, second.id))) {
      const line = keyContactLine(person);
      if (line) contacts.push(line);
    }
    if (subject.kind === "person" || subject.kind === "meeting") for (const personId of stakeholderPersons) if (reader.personVisible(personId)) contacts.push(...ownerLines(personId));
    if (subject.kind === "organisation") contacts.push(...ownerLines(subject.rootId));

    // The artefacts a person is linked to: issues, risks, positions, commitments.
    const linkedTo = (table: ArtefactTable): Array<{ id: string; link: LaidLink }> => {
      const found = new Map<string, LaidLink>();
      for (const personId of stakeholderPersons) for (const link of reader.linksOf(personId)) if (link.artefactTable === table && !found.has(link.artefactId)) found.set(link.artefactId, link);
      return [...found].map(([id, link]) => ({ id, link }));
    };
    const personLike = subject.kind === "person" || subject.kind === "meeting";
    const byTitle = <T extends { title: string; id: string }>(rows: T[]) => rows.sort((first, second) => byText(first.title, second.title) || byText(first.id, second.id));

    const issueRows: Array<{ issue: LaidIssue; link?: LaidLink }> = personLike
      ? linkedTo("issue").map(({ id, link }) => ({ issue: issues.get(id)!, link })).filter(({ issue }) => issue.status.toLowerCase() !== "closed")
      : subject.kind === "issue" ? [{ issue: issues.get(subject.rootId)! }] : [];
    for (const { issue, link } of byTitle(issueRows.map((row) => ({ ...row, title: row.issue.title, id: row.issue.id })))) {
      sections.get("current-issues")!.push({ templateId: "ISSUE", kind: "from-records", sourceIds: link ? [issue.id, link.id] : [issue.id] });
    }

    const riskRows = personLike ? linkedTo("risk").map(({ id, link }) => ({ risk: risks.get(id)!, link })).filter(({ risk }) => risk.status.toLowerCase() !== "closed") : [];
    for (const { risk, link } of byTitle(riskRows.map((row) => ({ ...row, title: row.risk.title, id: row.risk.id })))) {
      sections.get("risks")!.push({ templateId: "RISK", kind: "from-records", sourceIds: [risk.id, link.id] });
    }

    // Approved positions: the current approved version only, word for word; a position is read when the person links to it, or its issue is the subject.
    const positionRows: Array<{ position: LaidPosition; link?: LaidLink }> = personLike
      ? linkedTo("position").map(({ id, link }) => ({ position: positions.get(id)!, link }))
      : subject.kind === "issue" ? layout.positions.filter((position) => position.issueId === subject.rootId && reader.seesRow("position", position)).map((position) => ({ position })) : [];
    const approved = positionRows.filter(({ position }) => position.currentVersionId !== null && versionOwner.has(position.currentVersionId)
      && reader.seesRow("position-version", versionOwner.get(position.currentVersionId)!));
    for (const { position, link } of byTitle(approved.map((row) => ({ ...row, title: row.position.title, id: row.position.id })))) {
      sections.get("approved-positions")!.push({ templateId: "POSITION", kind: "from-records", sourceIds: link ? [position.id, position.currentVersionId!, link.id] : [position.id, position.currentVersionId!] });
    }

    // Open commitments: overdue first, then the earliest due date.
    const commitmentRows = personLike ? linkedTo("commitment").map(({ id, link }) => ({ commitment: commitments.get(id)!, link })).filter(({ commitment }) => !["done", "cancelled"].includes(commitment.status)) : [];
    commitmentRows.sort((first, second) => Number(isOverdue(second.commitment)) - Number(isOverdue(first.commitment)) || byText(first.commitment.dueDate, second.commitment.dueDate) || byText(first.commitment.id, second.commitment.id));
    for (const { commitment, link } of commitmentRows) sections.get("open-commitments")!.push({ templateId: "COMMITMENT", kind: "from-records", sourceIds: [commitment.id, link.id] });

    // Recent interactions: newest first; each with its links.
    for (const one of inFrame) {
      sections.get("recent-interactions")!.push({ templateId: "INTERACTION", kind: "from-records", sourceIds: [one.id, ...reader.linksOfArtefact(one.id).slice(0, CITATION_CAP - 1).map((link) => link.id)] });
    }

    // Points to note: relationship status (a column-profile holder only), overdue commitments, positions past review.
    const points = sections.get("points-to-note")!;
    const statusOf = (stakeholderId: string): LaidAssessment | undefined => {
      if (!reader.user.holdsColumnProfile) return undefined;
      const latest = assessmentsOf(stakeholderId).filter((one) => reader.seesRow("assessment", one)).sort((first, second) => byText(second.assessedOn, first.assessedOn) || byText(first.id, second.id))[0];
      return latest && (latest.status === "cooling" || latest.status === "at-risk") ? latest : undefined;
    };
    const statusSources = subject.kind === "organisation" ? [subject.rootId] : personLike ? stakeholderPersons.filter((id) => reader.personVisible(id)) : [];
    for (const stakeholderId of statusSources) {
      const latest = statusOf(stakeholderId);
      if (latest) points.push({ templateId: "POINT-STATUS", kind: "from-records", sourceIds: [latest.id], pointKind: "relationship-status" });
    }
    if (personLike) {
      for (const { commitment } of commitmentRows.filter(({ commitment }) => isOverdue(commitment))) points.push({ templateId: "POINT-OVERDUE", kind: "from-records", sourceIds: [commitment.id], pointKind: "overdue-commitment" });
      for (const { position } of byTitle(approved.filter(({ position }) => position.nextReviewDate < isoDay(TODAY_DAYS)).map((row) => ({ ...row, title: row.position.title, id: row.position.id })))) {
        points.push({ templateId: "POINT-REVIEW", kind: "from-records", sourceIds: [position.id], pointKind: "position-review-due" });
      }
    }

    // The caps: each section keeps its first lines, and the rest is counted in `notShown` (data-model section 3 "At the cap").
    const laid: KeySection[] = SECTION_IDS.map((id) => {
      const lines = sections.get(id)!;
      const kept = lines.slice(0, SECTION_CAPS[id]);
      const notShown = lines.length - kept.length;
      return { id, noneRecorded: kept.length === 0 && notShown === 0, notShown, lines: kept };
    });
    return { roleIds, laid, inFrame, countsByType, oldest, newest, commitmentRows, approved, issueRows };
  }

  // ---------------------------------------------------------------------------------------------
  // The assistant lines (FR-028): what the seed holds for a user who is offered AI lines

  function assistantLinesOf(subject: Subject, pack: ReturnType<typeof packOf>): AssistantLine[] {
    if (subject.kind !== "person" && subject.kind !== "meeting") return [];
    const target = subject.place;
    const passing = pack.inFrame.filter((one) => isNoMoreRestricted(one, target));
    const failing = pack.inFrame.filter((one) => !isNoMoreRestricted(one, target));
    const cite = (id: string) => `interaction:${id}`;
    const lines: AssistantLine[] = [];
    if (subject.subjectKey === "BRF-LONG-01") {
      // 8 lines of 10 citations each, newest first (FR-030 BRF-LONG-01).
      for (let index = 0; index < AI_LINE_CAP; index += 1) {
        const chunk = passing.slice(index * CITATION_CAP, (index + 1) * CITATION_CAP);
        if (chunk.length < CITATION_CAP) break;
        lines.push({
          lineType: index < 4 ? "relationship-summary" : "insight",
          text: `Ten confirmed interactions are recorded between ${dateOf(chunk[chunk.length - 1].occurredAt)} and ${dateOf(chunk[0].occurredAt)} (group ${index + 1}).`,
          citations: chunk.map((one) => cite(one.id)),
        });
      }
      return lines;
    }
    if (passing.length > 0) {
      lines.push({
        lineType: "relationship-summary",
        text: `${passing.length} confirmed interaction${passing.length === 1 ? " is" : "s are"} on record between ${dateOf(passing[passing.length - 1].occurredAt)} and ${dateOf(passing[0].occurredAt)}.`,
        citations: passing.slice(0, CITATION_CAP).map((one) => cite(one.id)),
      });
    }
    // One line for each interaction that is more restricted than the subject: the hub's log rule must drop it (N1).
    for (const one of failing.slice(0, 2)) lines.push({ lineType: "insight", text: `A ${one.type} on ${dateOf(one.occurredAt)} is on record for this subject.`, citations: [cite(one.id)] });
    for (const { commitment } of pack.commitmentRows.filter(({ commitment }) => isOverdue(commitment)).slice(0, 2)) {
      lines.push({ lineType: "insight", text: `The commitment "${commitment.title}" was due on ${commitment.dueDate} and is still open.`, citations: [`commitment:${commitment.id}`] });
    }
    return lines.slice(0, AI_LINE_CAP);
  }

  // ---------------------------------------------------------------------------------------------
  // The entries

  const entries: KeyEntry[] = [];
  const subjects: BriefingAnswerKey["subjects"] = [];
  const emptyReading = (applies: boolean): HistoryReading => ({ applies, first: null, latest: null, countsByType: {}, sourceIds: [] });
  const CAUSES = ["executive", "ai-off", "mode-off", "assistant-down", "log-rule"] as const;

  const canCreate = (user: SeededHubUserEntry) => userMayAct(user, "create", "srih_interactions", true);
  const canExport = (user: SeededHubUserEntry) => userMayAct(user, "export", "srih_interactions", false);
  const canView = (user: SeededHubUserEntry) => userMayAct(user, "view", "contacts", false);

  function entryOf(subject: Subject, userKey: string, hubUserId: string, filterCase: "default" | "non-default", frame: PlanFilter, visibleToUser: boolean, access: KeyEntry["access"]): KeyEntry {
    const user = userOf(hubUserId);
    const reader = readerOf(user);
    const roleIds = frame.roles.map((role) => layout.roleIds[role]).sort(byText);
    const base = { subjectKey: subject.subjectKey, subjectKind: subject.kind, subjectId: subject.subjectId, userKey, hubUserId, filterCase, timeFrame: frame.timeFrame, roleIds, backend: "SYS-006" as const };
    const refused = (why: KeyEntry["access"]): KeyEntry => ({
      ...base, access: why, sections: [], aiOffered: false, notices: [], interimNotices: [], export: "refused", aiLogIdsAbsent: [], accessLogIds: [], assistantLines: [],
      relationshipHistory: { source: "from-records", fromRecordsByCause: Object.fromEntries(CAUSES.map((cause) => [cause, emptyReading(false)])) as KeyEntry["relationshipHistory"]["fromRecordsByCause"] },
    });
    if (access !== "ok") return refused(access);
    if (!canView(user)) return refused("forbidden");
    if (!visibleToUser) return refused("not_found");

    const pack = packOf(reader, subject, frame);
    const aiOffered = canCreate(user);
    const lineSources = pack.laid.flatMap((section) => section.lines.flatMap((line) => line.sourceIds));
    const candidates = new Set<string>([
      ...pack.inFrame.map((one) => one.id), ...pack.commitmentRows.map(({ commitment }) => commitment.id), ...pack.issueRows.map(({ issue }) => issue.id),
      ...pack.approved.map(({ position }) => position.currentVersionId!),
      ...pack.laid.find((section) => section.id === "risks")!.lines.map((line) => line.sourceIds[0]),
    ]);
    const placeOfId = (id: string): Placed | undefined => interactions.get(id) ?? commitments.get(id) ?? issues.get(id) ?? risks.get(id) ?? versionOwner.get(id);
    const absent = [...candidates].filter((id) => { const place = placeOfId(id); return place !== undefined && !isNoMoreRestricted(place, subject.place); }).sort(byText);
    const everyPlace = (id: string): Placed | undefined => placeOfId(id) ?? layout.persons.find((one) => one.id === id) ?? layout.organisations.find((one) => one.id === id)
      ?? layout.links.find((one) => one.id === id) ?? positions.get(id) ?? layout.assignments.find((one) => one.id === id);
    const statusIds = new Set(layout.assessments.map((one) => one.id));
    const accessLogIds = [...new Set([subject.rootId, ...lineSources])].filter((id) => {
      if (statusIds.has(id)) return true;
      const place = everyPlace(id);
      return place !== undefined && (place.sensitivity === "restricted" || isRingFenced(place));
    }).sort(byText);

    const reading = (applies: boolean): HistoryReading => ({
      applies,
      first: pack.oldest ? { id: pack.oldest.id, date: dateOf(pack.oldest.occurredAt), type: pack.oldest.type } : null,
      latest: pack.newest ? { id: pack.newest.id, date: dateOf(pack.newest.occurredAt), type: pack.newest.type } : null,
      countsByType: Object.fromEntries(Object.entries(pack.countsByType).sort(([first], [second]) => byText(first, second))),
      sourceIds: pack.inFrame.slice(0, CITATION_CAP).map((one) => one.id),
    });
    const notices = [
      ...(aiOffered ? [] : ["ai-not-for-role"]),
      ...(pack.laid.some((section) => section.notShown > 0) ? ["pack-shortened"] : []),
      ...(subject.kind === "meeting" && (subject.invited ?? 0) > (subject.matched ?? 0) ? ["some-invitees-not-covered"] : []),
    ];
    return {
      ...base, access: "ok", sections: pack.laid, aiOffered,
      relationshipHistory: {
        source: aiOffered ? "ai" : "from-records",
        fromRecordsByCause: {
          executive: reading(!aiOffered), "ai-off": reading(aiOffered), "mode-off": reading(aiOffered), "assistant-down": reading(aiOffered), "log-rule": reading(aiOffered),
        },
      },
      notices, interimNotices: aiOffered ? ["ai-unavailable", ...notices] : notices,
      export: canCreate(user) && canExport(user) ? "allowed" : "refused",
      aiLogIdsAbsent: absent, accessLogIds,
      assistantLines: aiOffered ? assistantLinesOf(subject, pack) : [],
    };
  }

  const frames = (nonDefault: PlanFilter): Array<["default" | "non-default", PlanFilter]> => [["default", { timeFrame: "last-6-months", roles: [] }], ["non-default", nonDefault]];

  for (const planned of plan.subjects) {
    const root = [...layout.persons, ...layout.organisations, ...layout.issues].find((one) => one.id === layout.idOf[planned.record]) as LaidPerson | LaidOrganisation | LaidIssue;
    const place: Placed = { scope: root.scope, sensitivity: root.sensitivity, ownerId: root.ownerId };
    const subject: Subject = { subjectKey: planned.subjectKey, kind: planned.kind, subjectId: root.id, place, personIds: planned.kind === "person" ? [root.id] : [], rootId: root.id };
    subjects.push({ subjectKey: planned.subjectKey, subjectKind: planned.kind, subjectId: root.id });
    for (const [userKey, hubUserId] of Object.entries(layout.userIds)) {
      const reader = readerOf(userOf(hubUserId));
      const kindSet = planned.kind === "person" ? "person" : planned.kind === "organisation" ? "organisation" : "issue";
      for (const [filterCase, frame] of frames(planned.nonDefault)) entries.push(entryOf(subject, userKey, hubUserId, filterCase, frame, reader.seesRow(kindSet, place), "ok"));
    }
  }

  // The meetings: the owner of the calendar asks (a calendar is the user's own). The invitees match a person when exactly one verified person the
  // user may open has the address as its work email (FR-003). The opt-in is the seeded user's own (`calendarOptIn`).
  for (const meeting of layout.meetings as LaidMeeting[]) {
    const planned = plan.meetings.find((one) => one.subjectKey === meeting.subjectKey)!;
    const owner = userOf(meeting.ownerUserId);
    const reader = readerOf(owner);
    const matched = meeting.attendees.flatMap((attendee) => {
      const found = layout.persons.filter((person) => person.email.toLowerCase() === attendee.address.toLowerCase() && person.verified && reader.seesRow("person", person));
      return found.length === 1 ? [found[0]] : [];
    });
    const place: Placed = matched[0] ? { scope: matched[0].scope, sensitivity: matched[0].sensitivity, ownerId: matched[0].ownerId } : { scope: "network", sensitivity: "general", ownerId: meeting.ownerUserId };
    const subject: Subject = { subjectKey: meeting.subjectKey, kind: "meeting", subjectId: meeting.subjectId, place, personIds: matched.map((person) => person.id), rootId: meeting.eventId, matched: matched.length, invited: meeting.attendees.length };
    subjects.push({ subjectKey: meeting.subjectKey, subjectKind: "meeting", subjectId: meeting.subjectId });
    // A meeting none of whose invitees match a person is still a pack: every section says "None recorded" and the invitees left out are
    // said once (Story 2 scenario 4), so it is "ok" here and its sections are empty because no person is matched.
    const access: KeyEntry["access"] = owner.calendarOptIn === true ? "ok" : "not-opted-in";
    for (const [filterCase, frame] of frames(planned.nonDefault)) entries.push(entryOf(subject, meeting.ownerUserKey, meeting.ownerUserId, filterCase, frame, true, access));
  }

  return {
    packVersion: inputs.packVersion,
    calendarAnchorT: inputs.calendarAnchorT,
    counts: { subjects: subjects.length, entries: entries.length, readable: entries.filter((entry) => entry.access === "ok").length },
    subjects,
    entries,
  };
}
