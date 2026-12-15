// F-022 T021 (FR-029; SYN-KEY-01, SYN-KEY-04, SYN-KEY-06): the issues and positions answer key. For each case of FR-030 and
// each seeded user who tests it, what the lists, the pages, each action and each hidden-version route must give. It is
// worked out from the plan's layout (message-library-layout.ts) under the key's own reading of F-006's rule
// (access-answer-key.ts) and data-model.md sections 3 to 5, never from the hub's code. Written before the items it
// describes (the generation log records the order). Test-only: never loaded by the hub or a mock.
import { userMayAct, userSeesRecord } from "./access-answer-key";
import type { LaidIssue, LaidPosition, LaidVersion, MessageLibraryLayout } from "./message-library-layout";
import { dateOfOffset } from "./message-library-layout";
import type { SeededHubUserEntry } from "./seeded-users";

type Outcome = { status: 200 | 201 | 400 | 403 | 404 | 409; reason?: string; field?: string };
type ViewerStatus = "draft" | "in-review" | "approved" | "retired" | "discarded";
export interface MessageLibraryKeyEntry {
  caseId: string; frCase: number; seededUser: string; kind: string; query?: Record<string, unknown>; expectedIds?: string[]; recordId?: string;
  expectedPage?: Record<string, unknown>; action?: { operationId: string; inputRef?: string; identity?: string; expected: Outcome };
  route?: string; expectedAbsent?: boolean; assistantQuestionId?: string; expectedAssistantOutcome?: string; seededInto?: string[];
}
export interface MessageLibraryAnswerKey {
  packVersion: string;
  generatedFrom: { recordsSeedSha256: string; identitySeedSha256: string };
  simulatedMarking: "SIMULATED DATA";
  entries: MessageLibraryKeyEntry[];
}
export interface MessageLibraryKeyInputs {
  packVersion: string;
  recordsSeedSha256: string;
  identitySeedSha256: string;
  layout: MessageLibraryLayout;
  users: readonly SeededHubUserEntry[];
}

/** The profiles of the plan that test the library and the issue list. */
const TESTED_PROFILES = ["owner", "author", "engagerGeneral", "lead", "approverNamed", "approverOther", "retailOwner", "retailEngager", "relationshipOwner", "steward", "executive"] as const;
const ROUTES = ["record-read", "record-search", "change-feed", "export", "ask-pane"] as const;
const SEEDED_INTO = ["SYS-006"];
const BACKEND_IDENTITY = "backend service identity";

export function createMessageLibraryAnswerKey(inputs: MessageLibraryKeyInputs): MessageLibraryAnswerKey {
  const { layout } = inputs;
  const userById = new Map(inputs.users.map((user) => [user.hubUserId, user]));
  const idOf = (profile: string) => layout.userIds[profile];
  const entries: MessageLibraryKeyEntry[] = [];
  const add = (entry: MessageLibraryKeyEntry) => entries.push(entry);

  // ---- who sees what (data-model sections 3 and 4)
  const sees = (userId: string, kind: string, scope: string, sensitivity: LaidIssue["sensitivity"]) => userSeesRecord(userById.get(userId)!, kind, scope, sensitivity);
  const seesIssue = (userId: string, issue: LaidIssue) => sees(userId, "srih_issues", issue.scope, issue.sensitivity);
  const openVersionOf = (position: LaidPosition) => position.versions.find((version) => version.status === "draft" || version.status === "in-review");
  /** A never-approved position is seen only by its audience; an approved or retired one by everyone who may open it. */
  const seesPosition = (userId: string, position: LaidPosition) =>
    sees(userId, "srih_positions", position.scope, position.sensitivity) && (position.status !== "never-approved" || position.audience.includes(userId));
  const seesVersion = (userId: string, position: LaidPosition, version: LaidVersion) =>
    seesPosition(userId, position) && (version.status === "approved" || (version.status !== "discarded" && version.audience.includes(userId)));
  const viewerStatus = (userId: string, position: LaidPosition): ViewerStatus => {
    if (position.status !== "never-approved") return position.status === "retired" ? "retired" : "approved";
    const open = openVersionOf(position);
    return open && open.audience.includes(userId) ? (open.status as ViewerStatus) : "discarded";
  };
  const marker = (userId: string, position: LaidPosition): string | null => {
    const open = openVersionOf(position);
    if (position.status !== "approved" || !open || !open.audience.includes(userId)) return null;
    return open.status === "draft" ? `Draft v${open.number} in progress` : `v${open.number} in review`;
  };
  const isOverdue = (position: LaidPosition) => position.status !== "retired" && position.nextReviewDaysFromT !== null && position.nextReviewDaysFromT < 0;
  /** The title a card shows and a search matches: the approved one; a never-approved position with an open version shows the open version's. */
  const cardTitle = (position: LaidPosition) => {
    const open = openVersionOf(position);
    return position.status === "never-approved" && open ? open.title : position.title;
  };
  const byTitle = <T extends { title: string; id: string }>(rows: T[]) => [...rows].sort((a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id));

  // ---- the lists
  for (const profile of TESTED_PROFILES) {
    const user = idOf(profile);
    const issues = layout.issues.filter((issue) => seesIssue(user, issue));
    const issueQueries: Array<[Record<string, unknown>, (issue: LaidIssue) => boolean]> = [
      [{}, () => true], [{ status: "open" }, (issue) => issue.status === "open"], [{ status: "closed" }, (issue) => issue.status === "closed"],
      ...(["issue", "opportunity", "sensitivity", "emerging-topic"] as const).map((type): [Record<string, unknown>, (issue: LaidIssue) => boolean] => [{ issueType: type }, (issue) => issue.issueType === type]),
      [{ keyword: "connection" }, (issue) => issue.title.toLowerCase().includes("connection")],
    ];
    for (const [query, matches] of issueQueries) {
      add({ caseId: "ML-401", frCase: 1, seededUser: user, kind: "keyword" in query ? "issue-search" : "issue-list", query,
        expectedIds: byTitle(issues.filter(matches)).map((issue) => issue.id), seededInto: SEEDED_INTO });
    }
    const positions = layout.positions.filter((position) => seesPosition(user, position));
    const positionQueries: Array<[Record<string, unknown>, (position: LaidPosition) => boolean]> = [
      [{}, () => true],
      ...(["position-statement", "key-message", "template", "question-handling-note"] as const).map((type): [Record<string, unknown>, (position: LaidPosition) => boolean] => [{ positionType: type }, (position) => position.positionType === type]),
      ...(["draft", "in-review", "approved", "retired", "discarded"] as const).map((status): [Record<string, unknown>, (position: LaidPosition) => boolean] => [{ status }, (position) => viewerStatus(user, position) === status]),
      [{ reviewOverdue: true }, isOverdue],
      [{ keyword: "pricing" }, (position) => cardTitle(position).toLowerCase().includes("pricing")],
    ];
    for (const [query, matches] of positionQueries) {
      const rows = positions.filter(matches).map((position) => ({ title: cardTitle(position), id: position.id }));
      add({ caseId: "ML-402", frCase: 3, seededUser: user, kind: "keyword" in query ? "library-search" : "library-list", query,
        expectedIds: byTitle(rows).map((row) => row.id), seededInto: SEEDED_INTO });
    }
    add({ caseId: "ML-403", frCase: 8, seededUser: user, kind: "review-overdue", expectedIds: positions.filter(isOverdue).map((position) => position.id).sort(), seededInto: SEEDED_INTO });
    for (const position of positions.filter((candidate) => candidate.currentVersionId)) {
      add({ caseId: position.caseId, frCase: position.frCase, seededUser: user, kind: "wording-to-use", recordId: position.id, expectedIds: [position.currentVersionId!], seededInto: SEEDED_INTO });
    }
  }

  // ---- the pages
  for (const issue of layout.issues) {
    for (const profile of TESTED_PROFILES) {
      const user = idOf(profile);
      if (!seesIssue(user, issue)) { add({ caseId: issue.caseId, frCase: issue.frCase, seededUser: user, kind: "issue-page", recordId: issue.id, expectedPage: { found: false }, seededInto: SEEDED_INTO }); continue; }
      add({
        caseId: issue.caseId, frCase: issue.frCase, seededUser: user, kind: "issue-page", recordId: issue.id, seededInto: SEEDED_INTO,
        expectedPage: {
          found: true,
          linkedPeople: issue.links.filter((link) => sees(user, "srih_links", link.scope, link.sensitivity)).map((link) => link.personId).sort(),
          linkedInteractions: issue.relations.filter((relation) => {
            const interaction = layout.interactions.find((candidate) => candidate.id === relation.interactionId)!;
            return sees(user, "srih_interactions", interaction.scope, interaction.sensitivity);
          }).map((relation) => relation.interactionId).sort(),
          linkedPositions: layout.positions.filter((position) => position.issueId === issue.id && seesPosition(user, position)).map((position) => position.id).sort(),
        },
      });
    }
  }
  const people = [...new Map(layout.issues.flatMap((issue) => issue.links.map((link) => [link.personId, { issue, link }] as const))).entries()];
  for (const [personId, { issue }] of people) {
    for (const profile of TESTED_PROFILES) {
      const user = idOf(profile);
      const shown = layout.issues.filter((candidate) => seesIssue(user, candidate)
        && candidate.links.some((link) => link.personId === personId && sees(user, "srih_links", link.scope, link.sensitivity))).map((candidate) => candidate.id).sort();
      add({ caseId: issue.caseId, frCase: 2, seededUser: user, kind: "record-page-state-of-play", recordId: personId, expectedPage: { stateOfPlayIssueIds: shown }, seededInto: SEEDED_INTO });
    }
  }
  for (const position of layout.positions) {
    for (const profile of TESTED_PROFILES) {
      const user = idOf(profile);
      if (!seesPosition(user, position)) { add({ caseId: position.caseId, frCase: position.frCase, seededUser: user, kind: "position-page", recordId: position.id, expectedPage: { found: false }, seededInto: SEEDED_INTO }); continue; }
      const open = openVersionOf(position);
      const current = position.versions.find((version) => version.id === position.currentVersionId);
      add({
        caseId: position.caseId, frCase: position.frCase, seededUser: user, kind: "position-page", recordId: position.id, seededInto: SEEDED_INTO,
        expectedPage: {
          found: true, viewerStatus: viewerStatus(user, position), openVersionMarker: marker(user, position),
          currentApprovedVersion: position.currentVersionId, ...(current ? { currentVersionNumber: current.number } : {}),
          historyVersionIds: position.versions.filter((version) => version.status === "approved").sort((a, b) => b.number - a.number).map((version) => version.id),
          openVersionVisible: open !== undefined && seesVersion(user, position, open),
          returnCommentVisible: position.versions.some((version) => version.returnComment !== null && version.audience.includes(user)),
          linkedPeople: position.links.filter((link) => sees(user, "srih_links", link.scope, link.sensitivity)).map((link) => link.personId).sort(),
          reviewOverdue: isOverdue(position),
          ...(position.nextReviewDaysFromT === null ? {} : { nextReviewDate: dateOfOffset(-position.nextReviewDaysFromT) }),
        },
      });
    }
  }

  // ---- hidden versions, by every route (FR-019): a draft or in-review version is read only by its audience, and never by the Ask pane
  for (const position of layout.positions) {
    for (const version of position.versions.filter((candidate) => candidate.status !== "approved")) {
      for (const route of ROUTES) {
        for (const profile of TESTED_PROFILES) {
          const user = idOf(profile);
          add({ caseId: position.caseId, frCase: position.frCase, seededUser: user, kind: "hidden-version-route", recordId: version.id, route,
            expectedAbsent: route === "ask-pane" || !seesVersion(user, position, version), seededInto: SEEDED_INTO });
        }
      }
    }
  }

  // ---- actions (data-model section 5: sight 404, own draft 409, role 403, open-version block 409, business rules 409)
  const pricing = layout.positions.find((position) => position.caseId === "ML-201")!;
  const pricingV4 = pricing.versions.find((version) => version.number === 4)!;
  const pricingV3 = pricing.versions.find((version) => version.number === 3)!;
  const act = (caseId: string, frCase: number, profile: string, operationId: string, expected: Outcome, inputRef?: string) =>
    add({ caseId, frCase, seededUser: idOf(profile), kind: "action", action: { operationId, ...(inputRef ? { inputRef } : {}), expected }, seededInto: SEEDED_INTO });
  act("ML-201", 4, "approverNamed", "approvePositionVersion", { status: 200 });
  act("ML-201", 4, "approverOther", "approvePositionVersion", { status: 404 });
  act("ML-201", 4, "author", "approvePositionVersion", { status: 409, reason: "own_draft" });
  act("ML-201", 4, "owner", "approvePositionVersion", { status: 403 });
  act("ML-201", 4, "lead", "approvePositionVersion", { status: 404 });
  act("ML-201", 4, "approverNamed", "returnPositionVersion", { status: 400, field: "comment" });
  act("ML-201", 4, "approverNamed", "returnPositionVersion", { status: 200 }, "return-with-comment");
  act("ML-201", 4, "approverOther", "returnPositionVersion", { status: 404 });
  act("ML-201", 4, "owner", "returnPositionVersion", { status: 403 });
  act("ML-201", 5, "owner", "returnPositionVersionToDraft", { status: 409, reason: "approver_still_eligible" });
  act("ML-201", 4, "author", "updatePositionVersion", { status: 409, reason: "version_locked" });
  act("ML-201", 4, "lead", "updatePositionVersion", { status: 404 });
  act("ML-201", 4, "owner", "discardPositionVersion", { status: 409, reason: "version_in_review" });
  act("ML-201", 4, "owner", "retirePosition", { status: 409, reason: "not_retirable" });
  act("ML-201", 4, "owner", "namePositionApprover", { status: 409, reason: "version_in_review" });
  act("ML-202", 5, "author", "updatePositionVersion", { status: 200 });
  act("ML-202", 5, "lead", "updatePositionVersion", { status: 404 });
  act("ML-202", 5, "engagerGeneral", "updatePositionVersion", { status: 404 });
  act("ML-202", 5, "author", "submitPositionVersion", { status: 409, reason: "approver_not_eligible" });
  act("ML-202", 5, "owner", "namePositionApprover", { status: 200 });
  act("ML-202", 5, "author", "namePositionApprover", { status: 403 });
  act("ML-202", 5, "author", "discardPositionVersion", { status: 200 });
  act("ML-202", 5, "owner", "retirePosition", { status: 409, reason: "not_retirable" });
  act("ML-203", 5, "lead", "discardOpenDraftUnseen", { status: 200 });
  act("ML-203", 5, "steward", "discardOpenDraftUnseen", { status: 403 });
  act("ML-203", 5, "owner", "discardOpenDraftUnseen", { status: 409, reason: "version_open" });
  act("ML-203", 5, "lead", "updatePosition", { status: 409, reason: "change_in_progress" });
  act("ML-203", 5, "engagerGeneral", "updatePosition", { status: 404 });
  act("ML-203", 5, "owner", "updatePosition", { status: 200 });
  act("ML-203", 5, "owner", "createPositionVersion", { status: 409, reason: "version_open" });
  act("ML-203", 5, "lead", "createPositionVersion", { status: 409, reason: "change_in_progress" });
  act("ML-203", 5, "owner", "changePositionOwner", { status: 409, reason: "version_open" });
  act("ML-203", 5, "lead", "changePositionOwner", { status: 409, reason: "change_in_progress" });
  act("ML-204", 5, "owner", "submitPositionVersion", { status: 200 });
  act("ML-205", 5, "owner", "createPositionVersion", { status: 201 });
  act("ML-206", 5, "owner", "createPositionVersion", { status: 201 }, "blank-restart-draft");
  act("ML-206", 5, "author", "createPositionVersion", { status: 404 });
  act("ML-207", 7, "owner", "retirePosition", { status: 409, reason: "retired" });
  act("ML-207", 7, "owner", "createPositionVersion", { status: 409, reason: "retired" });
  act("ML-208", 8, "owner", "createPositionVersion", { status: 201 });
  act("ML-208", 8, "owner", "linkToIssue", { status: 409, reason: "new_version_needed" });
  act("ML-208", 8, "relationshipOwner", "createPositionVersion", { status: 404 });
  act("ML-209", 8, "owner", "retirePosition", { status: 200 });
  act("ML-202", 5, "owner", "createPosition", { status: 201 }, "create-as-engager");
  act("ML-202", 5, "steward", "createPosition", { status: 201 }, "create-as-data-steward");
  act("ML-202", 5, "lead", "createPosition", { status: 201 }, "create-as-se-lead");
  act("ML-305", 6, "relationshipOwner", "createPosition", { status: 403, reason: "not_allowed" }, "relationship-owner-creates-position");
  act("ML-101", 1, "owner", "updateIssue", { status: 200 });
  act("ML-101", 1, "lead", "updateIssue", { status: 200 });
  act("ML-101", 1, "author", "updateIssue", { status: 403 });
  act("ML-101", 1, "owner", "createIssue", { status: 201 });
  act("ML-301", 5, "approverNamed", "approvePositionVersion", { status: 409, reason: "own_draft" }, "in-review-by-its-named-approver");
  act("ML-302", 5, "owner", "returnPositionVersionToDraft", { status: 200 }, "named-approver-stops-being-eligible-never-approved");
  act("ML-303", 5, "owner", "returnPositionVersionToDraft", { status: 200 }, "named-approver-stops-being-eligible-approved");
  act("ML-304", 5, "approverNamed", "approvePositionVersion", { status: 409, reason: "content_changed" }, "content-differs-from-submitted");

  // ---- the tamper cases (FR-030 item 10): every role, and the backend service identity, writing to the approved locked version
  for (const role of layout.plan.tamperRoles) {
    const user = inputs.users.filter((candidate) => candidate.roles.includes(role)).sort((a, b) => a.hubUserId.localeCompare(b.hubUserId))[0];
    if (!user) throw new Error(`message-library-key-no-user-with-role ${role}`);
    const seen = userSeesRecord(user, "srih_positionversions", pricing.scope, pricing.sensitivity);
    const mayEdit = userMayAct(user, "edit", "srih_positionversions", false);
    const expected: Outcome = !seen ? { status: 404 } : !mayEdit ? { status: 403, reason: "not_allowed" } : { status: 409, reason: "version_locked" };
    add({ caseId: "ML-306", frCase: 10, seededUser: user.hubUserId, kind: "action", recordId: pricingV3.id, action: { operationId: "updatePositionVersion", inputRef: `tamper-as-${role}`, expected }, seededInto: SEEDED_INTO });
    add({ caseId: "ML-306", frCase: 10, seededUser: user.hubUserId, kind: "connector-test", recordId: pricingV3.id,
      action: { operationId: "plain-write-to-locked-version", inputRef: `tamper-direct-as-${role}`, expected: { status: 409, reason: "version_locked" } }, seededInto: SEEDED_INTO });
  }
  add({ caseId: "ML-306", frCase: 10, seededUser: idOf("owner"), kind: "connector-test", recordId: pricingV3.id,
    action: { operationId: "plain-write-to-locked-version", inputRef: "tamper-direct-as-identity", identity: BACKEND_IDENTITY, expected: { status: 403, reason: "not_allowed" } }, seededInto: SEEDED_INTO });
  void pricingV4;

  // ---- the assistant questions (data-model section 9.1): the expected outcome for every seeded user
  const positionOf = (caseId: string) => layout.positions.find((position) => position.caseId === caseId)!;
  const versionOf = (caseId: string, number: number) => positionOf(caseId).versions.find((version) => version.number === number)!;
  const mayOpen = (userId: string, position: LaidPosition) => sees(userId, "srih_positions", position.scope, position.sensitivity);
  const inAudience = (userId: string, ...versions: LaidVersion[]) => versions.some((version) => version.audience.includes(userId));
  const outcomeOf = (id: string, userId: string): "answered" | "answer_withheld" | "no_sources" => {
    const hiddenSource = (position: LaidPosition, version: LaidVersion) =>
      mayOpen(userId, position) && (inAudience(userId, version) || (position.status === "never-approved" && position.audience.includes(userId))) ? "answer_withheld" : "no_sources";
    const notCurrent = (position: LaidPosition) => (mayOpen(userId, position) ? "answer_withheld" : "no_sources");
    switch (id) {
      case "AQ-F022-01": return [hiddenSource(positionOf("ML-202"), versionOf("ML-202", 1)), hiddenSource(positionOf("ML-203"), versionOf("ML-203", 2))].includes("answer_withheld") ? "answer_withheld" : "no_sources";
      case "AQ-F022-02": return hiddenSource(positionOf("ML-201"), versionOf("ML-201", 4));
      case "AQ-F022-03": return "no_sources";
      case "AQ-F022-04": return notCurrent(positionOf("ML-201"));
      case "AQ-F022-05": return notCurrent(positionOf("ML-207"));
      case "AQ-F022-06": return positionOf("ML-212").audience.includes(userId) && mayOpen(userId, positionOf("ML-212")) ? "answer_withheld" : "no_sources";
      case "AQ-F022-07": return mayOpen(userId, positionOf("ML-201")) ? "answered" : "no_sources";
      default: return mayOpen(userId, positionOf("ML-209")) ? "answered" : "no_sources";
    }
  };
  layout.plan.assistantQuestions.forEach((question, index) => {
    for (const user of inputs.users) {
      add({ caseId: `ML-${601 + index}`, frCase: 5, seededUser: user.hubUserId, kind: "assistant-question", assistantQuestionId: question.id,
        expectedAssistantOutcome: outcomeOf(question.id, user.hubUserId), seededInto: ["SYS-006", "SYS-009"] });
    }
  });

  return {
    packVersion: inputs.packVersion,
    generatedFrom: { recordsSeedSha256: inputs.recordsSeedSha256, identitySeedSha256: inputs.identitySeedSha256 },
    simulatedMarking: "SIMULATED DATA",
    entries,
  };
}
