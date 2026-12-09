// F-018 T019 (FR-036; SYN-KEY-01, SYN-KEY-02, SYN-KEY-04, SYN-KEY-06): the capture answer key, built from the plan's
// cases before any message, meeting or record is made. It says what each seeded user should get. Test material only:
// it is never loaded into the hub or a mock. Shape: specs/018-capture/contracts/capture-answer-key.schema.json.
import {
  captureAccessFor, captureItemRowId, graphIdOf, loadCapturePlan, registerPersonRowId, userIdOf,
  type CaptureAccess, type CapturePlan, type PlannedCase, type PlannedExpectation, type PlannedTruth,
} from "./capture-plan";
import { hubRowId, type RecordPerson } from "./hub-records";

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
