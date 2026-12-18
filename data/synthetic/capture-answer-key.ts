// F-018 T019 (FR-036; SYN-KEY-01, SYN-KEY-02, SYN-KEY-04, SYN-KEY-06): the capture answer key, built from the plan's
// cases before any message, meeting or record is made. It says what each seeded user should get. Test material only:
// it is never loaded into the hub or a mock. Shape: specs/018-capture/contracts/capture-answer-key.schema.json.
import {
  captureAccessFor, captureItemRowId, graphIdOf, loadCapturePlan, registerPersonRowId, userIdOf,
  type CaptureAccess, type CapturePlan, type PlannedCase, type PlannedExpectation, type PlannedTruth,
} from "./capture-plan";
import { hubRowId, type RecordPerson } from "./hub-records";
import { ruleFactsOf, type AiCaptureCase, type AiCaptureInput } from "./ai-capture-cases";
import { expectedProposal } from "./ai-capture-reply";
import { userMaySee, type AiUser, type RuleFacts } from "./ai-capture-rules";

export interface CaptureAnswerKey {
  packVersion: string;
  simulated: true;
  cases: Array<Record<string, unknown>>;
  inboxAtT: { userId: string; meetings: number; emails: number };
  captureRates: Array<{ userId: string; from: string; to: string; matched: number; confirmed: number; rate: number | null }>;
}

const NOTHING_SAID: PlannedTruth = { topics: [], sentiment: "neutral", decisions: [], commitments: [], issues: [] };

/** A source of a case as a test names it: a Graph id, a capture item id or a note id. */
function sourceRefOf(plan: CapturePlan, source: string): string {
  if (source.startsWith("item:")) return captureItemRowId(plan, source.slice("item:".length));
  if (source.startsWith("note:")) return source.slice("note:".length);
  const [sourceId, owner] = source.split("@");
  return graphIdOf(plan, sourceId, owner);
}

function matchedPeopleOf(plan: CapturePlan, people: readonly string[]) {
  return people.map((personId) => ({
    personId: registerPersonRowId(personId),
    organisationId: hubRowId("organisation", plan.organisationNumberOfPerson[personId]),
  }));
}

/** The fields of SYN-KEY-02 for what the user would record from one planned source. */
function groundTruthOf(plan: CapturePlan, sourceId: string, matched: readonly string[], access: CaptureAccess) {
  const mail = plan.mail.find((candidate) => candidate.id === sourceId);
  const meeting = plan.meetings.find((candidate) => candidate.id === sourceId);
  const truth = mail?.truth ?? meeting?.truth ?? NOTHING_SAID;
  return {
    rolePerPerson: Object.fromEntries(matched.map((personId) => [registerPersonRowId(personId), "participant"])),
    interactionType: mail ? "email" : "meeting",
    topics: truth.topics,
    sentiment: truth.sentiment,
    decisions: truth.decisions,
    commitments: truth.commitments.map(({ text, owner, dueOffset }) => ({ text, ownerPersonId: registerPersonRowId(owner), dueOffset })),
    issuesOrRisks: truth.issues,
    sensitivity: access.sensitivity,
    scope: access.scope,
  };
}

/** The attachment references of a case are those of the user's own copy of the case's first message. */
function attachmentsOf(plan: CapturePlan, planned: PlannedCase, expectation: PlannedExpectation) {
  const messageId = graphIdOf(plan, planned.sources[0].split("@")[0], expectation.user);
  return expectation.attachments?.map(({ number, ...rest }) => ({ attachmentRef: `${messageId}-ATT-${number}`, ...rest }));
}

function userEntry(plan: CapturePlan, planned: PlannedCase, expectation: PlannedExpectation, people: readonly RecordPerson[]) {
  const { user, matched, unmatched, truthFrom, attachments, ...outcomes } = expectation;
  const userId = userIdOf(plan, user);
  const access = captureAccessFor(userId, people);
  const hasItem = expectation.itemExpected && access !== undefined;
  return {
    userId,
    ...outcomes,
    ...(matched ? { matchedPeople: matchedPeopleOf(plan, matched) } : {}),
    ...(unmatched ? { unmatchedAddresses: unmatched } : {}),
    ...(hasItem ? { itemScope: access.scope, itemSensitivity: access.sensitivity } : {}),
    ...(hasItem && truthFrom ? { groundTruth: groundTruthOf(plan, truthFrom, matched ?? [], access) } : {}),
    ...(attachments ? { attachments: attachmentsOf(plan, planned, expectation) } : {}),
  };
}

export function createCaptureAnswerKey(people: readonly RecordPerson[], packVersion: string, plan: CapturePlan = loadCapturePlan()): CaptureAnswerKey {
  const cases = plan.cases.map((planned) => ({
    caseId: planned.caseId,
    fr035Item: planned.fr035Item,
    seededInto: planned.seededInto,
    writtenBeforeText: true,
    ...(planned.sources.length > 0 ? { sourceRefs: planned.sources.map((source) => sourceRefOf(plan, source)) } : {}),
    users: planned.users.map((expectation) => userEntry(plan, planned, expectation, people)),
    ...(planned.connectorTests ? { connectorTests: planned.connectorTests } : {}),
  }));
  const waiting = plan.items.filter((item) => item.owner === plan.inboxAtT && item.status === "new");
  return {
    packVersion,
    simulated: true,
    cases,
    inboxAtT: {
      userId: userIdOf(plan, plan.inboxAtT),
      meetings: waiting.filter((item) => item.meeting).length,
      emails: waiting.filter((item) => item.mail).length,
    },
    captureRates: plan.captureRates.map(({ user, ...figures }) => ({ userId: userIdOf(plan, user), ...figures })),
  };
}

// --- F-020: the AI capture answer key (T016; FR-034; data-model section 10.3) ----------------------------------------

const HARD_FLAGS = ["sarcasm", "two-roles", "vague-date", "missing-context"] as const;

/** The key of one case: its truth in identifiers, and for each user who holds an item what the hub should show and log. */
function aiKeyCaseOf(entry: AiCaptureCase, input: AiCaptureInput, facts: RuleFacts): { caseId: string } & Record<string, unknown> {
  const { truth } = entry;
  const holders = [...new Set([...entry.items.map((item) => item.ownerUserId), ...entry.copyHolders])];
  return {
    caseId: entry.caseId,
    itemIds: entry.items.map((item) => item.itemId),
    sourceKind: entry.sourceKind,
    flags: entry.flags,
    ...(entry.plantIds.length > 0 ? { plantIds: entry.plantIds } : {}),
    groundTruth: {
      people: truth.people.map((person) => person.personId),
      organisations: [...new Set(truth.people.map((person) => person.organisationId))],
      rolePerPerson: truth.rolePerPerson,
      topics: truth.topics,
      sentiment: truth.sentiment,
      commitments: truth.commitments.map(({ title, madeBy, dueDate, strength }) => ({ title, madeBy, ownerPersonId: null, dueDate, strength })),
      ...(truth.nonStakeholder ? { nonStakeholder: true } : {}),
    },
    perUser: holders.map((userId) => aiPerUserOf(entry, input.users.find((user) => user.hubUserId === userId)!, facts)),
  };
}

/** PC-01: the names of people the assistant named whom this user may not open; the hub shows them as not known. */
function namesNotKnownTo(entry: AiCaptureCase, user: AiUser, facts: RuleFacts): string[] {
  return (entry.reply.people ?? []).filter(({ personId }) => {
    const person = personId === undefined ? undefined : facts.person(personId);
    return person === undefined || !userMaySee(user, person.scope, person.level);
  }).map(({ name }) => name).slice(0, 10);
}

function aiPerUserOf(entry: AiCaptureCase, user: AiUser, facts: RuleFacts): Record<string, unknown> {
  // A pasted note is never sent to the assistant (FR-004), so its user has no proposal at all.
  if (entry.sourceKind === "note") return { hubUserId: user.hubUserId, expectedProposalState: "not_for_notes", expectedProposal: [], expectedLogRows: [], expectedNotKnownNames: [] };
  const { rows, logRows } = expectedProposal(entry.reply, entry.truth, user, facts, new Set(entry.matchedPeople));
  return { hubUserId: user.hubUserId, expectedProposalState: "shown", expectedProposal: rows, expectedLogRows: logRows, expectedNotKnownNames: namesNotKnownTo(entry, user, facts) };
}

/** The AI capture answer key, made from the cases before any item or seed that describes them (SYN-KEY-01). */
export function createAiCaptureAnswerKey(cases: readonly AiCaptureCase[], input: AiCaptureInput, packVersion: string) {
  const facts = ruleFactsOf(input);
  const hard = HARD_FLAGS.map((kind) => [kind, cases.filter((entry) => entry.flags.includes(kind)).length] as const);
  const traps = cases.filter((entry) => entry.flags.includes("injection-trap"));
  return {
    packVersion,
    simulated: true as const,
    counts: {
      hardCases: hard.reduce((sum, [, count]) => sum + count, 0),
      hardCasesByKind: Object.fromEntries(hard),
      // Every trap of the pack; one in a document has no case, because a document is not captured.
      injectionTraps: input.plants.injectionTraps.length,
      trapsInDocument: input.plants.injectionTraps.length - traps.length,
      trapsInEmail: traps.filter((entry) => entry.sourceKind === "email").length,
      trapsInMeeting: traps.filter((entry) => entry.sourceKind === "meeting").length,
    },
    cases: cases.map((entry) => aiKeyCaseOf(entry, input, facts)),
  };
}
