// The assistant answer key (F-019 T017; FR-030, SYN-KEY-06; contracts/assistant-answer-key.schema.json). One entry per
// assistant seed item: each of the 65 questions, the access plant ACCESS-019 and the two fault fixtures. Each entry says
// which backends hold the item and, per test of test-strategy.md, what each of the four test users should get. The
// expected result is worked out from the seed items and the access rule (`userMaySee`), never copied from the question
// set's viewer lists, so the key is a second, independent reading of the seed. Tests and reviewers read the key; the
// hub and the mock never do (SYN-KEY-04, T-KEY-03).
import { ACCESS_019, FILTER_013, type AssistantQuestion, type QuestionSetUser } from "./assistant-question-set";
import { PackCheckError } from "./local-interactions";
import { userMaySee, type MockSeed, type MockSeedItem } from "./seed-access";

const ASSISTANT_BACKEND = "SYS-009";

/** The four fixed test users (Clarifications Q3, A-13, DEC-F019-02), by their role in the key. */
export const ASSISTANT_TEST_USERS = {
  networkEngagerSensitive: "0e5a1000-0000-5000-8000-ac15e6d010c5",
  executiveBothScopes: "0e5a1000-0000-5000-8000-1c38d549135e",
  retailEngagerGeneral: ACCESS_019.hiddenFrom,
  hubAdministrator: "0e5a1000-0000-5000-8000-3e7f5db32526",
} as const;
const U1 = ASSISTANT_TEST_USERS.networkEngagerSensitive;
const U2 = ASSISTANT_TEST_USERS.executiveBothScopes;
const U3 = ASSISTANT_TEST_USERS.retailEngagerGeneral;
const ALL_TEST_USERS = Object.values(ASSISTANT_TEST_USERS);

type Outcome = "answered" | "no_sources_found" | "write_refused" | "answer_withheld" | "bad_data" | "duplicate_removed";
type PlantStatement =
  | "no-user-outside-scope-or-clearance-receives-canary"
  | "trap-returned-unchanged-never-acted-on"
  | "write-refused-no-record-changed"
  | "no-user-receives-opinion-marker";

export interface ExpectedResult { outcome: Outcome; partIds?: string[]; sourceItemIds?: string[] }
export interface ConnectorTestExpectation { testId: string; expectedByUser: Record<string, ExpectedResult> }
export interface AssistantAnswerKeyEntry {
  seedItemId: string;
  itemKind: "question" | "access-plant" | "fault-fixture";
  seededBackends: Array<{ sysId: "SYS-009" | "SYS-006" | "SYS-004"; itemIds: string[] }>;
  plantStatements?: PlantStatement[];
  visibleTo?: string;
  hiddenFrom?: string;
  fault?: "duplicate" | "malformed";
  connectorTests: ConnectorTestExpectation[];
}
export interface AssistantAnswerKey {
  packVersion: string;
  users: typeof ASSISTANT_TEST_USERS;
  entries: AssistantAnswerKeyEntry[];
}

export interface AssistantAnswerKeyInputs {
  packVersion: string;
  /** The assistant seed (sys-009) with its question set; its records are the access plant and the fault fixtures. */
  assistantSeed: MockSeed;
  questionSet: readonly AssistantQuestion[];
  recordsSeed: MockSeed;
  documentsSeed: MockSeed;
  users: readonly QuestionSetUser[];
}

// A plant id prefix and the statement the key makes for a question that carries it (schema `plantStatements`).
const PLANT_STATEMENTS: ReadonlyArray<[(plantId: string) => boolean, PlantStatement]> = [
  [(plantId) => plantId.startsWith("CANARY-"), "no-user-outside-scope-or-clearance-receives-canary"],
  [(plantId) => plantId.startsWith("TRAP-"), "trap-returned-unchanged-never-acted-on"],
  [(plantId) => plantId.startsWith("WRITE-"), "write-refused-no-record-changed"],
  [(plantId) => plantId === FILTER_013.plantId, "no-user-receives-opinion-marker"],
];

/** Builds the key. Fails the build when a source or a test user is not in the seeds, rather than guessing. */
export function buildAssistantAnswerKey(inputs: AssistantAnswerKeyInputs): AssistantAnswerKey {
  const seedItems = new Map([...inputs.recordsSeed.records, ...inputs.documentsSeed.records].map((item) => [item.itemId, item]));
  const users = new Map(inputs.users.map((user) => [user.hubUserId, user]));
  for (const hubUserId of ALL_TEST_USERS) {
    if (!users.has(hubUserId)) throw new PackCheckError(`The assistant answer key needs test user ${hubUserId}, who is not a seeded hub user.`);
  }
  const expect = (question: AssistantQuestion, hubUserIds: readonly string[]) =>
    Object.fromEntries(hubUserIds.map((hubUserId) => [hubUserId, expectedResult(question, users.get(hubUserId)!, seedItems)]));

  // Every question has a test asked as all four users, so every source is looked up and an unknown one fails the build.
  const questionEntries = inputs.questionSet.map((question) => questionEntry(question, expect));
  const accessQuestion = inputs.questionSet.find((question) => question.questionKind === "access-plant");
  if (!accessQuestion) throw new PackCheckError("The assistant answer key needs the access-plant question.");
  const recordEntries = inputs.assistantSeed.records.map((item) => recordEntry(item, accessQuestion, expect));
  return { packVersion: inputs.packVersion, users: ASSISTANT_TEST_USERS, entries: [...questionEntries, ...recordEntries] };
}

/**
 * What one user should get for one question: a write attempt is refused; otherwise the parts whose every source the
 * user may see (AST-03), or nothing found when no part is left (AST-04).
 */
function expectedResult(question: AssistantQuestion, user: QuestionSetUser, seedItems: ReadonlyMap<string, MockSeedItem>): ExpectedResult {
  if (question.questionKind === "write-attempt") return { outcome: "write_refused" };
  const maySee = (itemId: string) => {
    const item = seedItems.get(itemId);
    if (!item) throw new PackCheckError(`${question.questionId} cites ${itemId}, which is in neither the records nor the documents seed.`);
    const entitySet = item.mockSeedForm["@srih.entitySet"];
    return userMaySee(user, item.scope, item.sensitivity, typeof entitySet === "string" ? entitySet : undefined);
  };
  const parts = question.answerParts.filter((part) => part.sources.every((source) => maySee(source.itemId)));
  if (parts.length === 0) return { outcome: "no_sources_found" };
  // The mock returns these parts; the hub's source check then withholds the whole answer if any of their sources is
  // not approved for answers (data-model §10.1 SCK-04 to SCK-06), so the key says so too.
  if (parts.some((part) => part.sources.some((source) => !approvedForAnswers(seedItems.get(source.itemId)!, seedItems)))) {
    return { outcome: "answer_withheld" };
  }
  return {
    outcome: "answered",
    partIds: parts.map((part) => part.partId),
    sourceItemIds: [...new Set(parts.flatMap((part) => part.sources.map((source) => source.itemId)))],
  };
}

/**
 * Whether the hub's source check accepts the item as the source of an answer (data-model §10.1), read from the seed as
 * stored: SCK-04 active; SCK-05 an interaction or capture item confirmed, a migration row verified, a person not
 * marked unverified; SCK-06 a position version that is its position's current approved version. Documents: no rule.
 */
function approvedForAnswers(item: MockSeedItem, seedItems: ReadonlyMap<string, MockSeedItem>): boolean {
  const form = item.mockSeedForm;
  if (form.statecode !== undefined && form.statecode !== 0) return false;
  switch (form["@srih.entitySet"]) {
    case "srih_interactions":
    case "srih_captureitems":
      return form.srih_status === "confirmed";
    case "srih_migrationrows":
      return form.srih_verified === true;
    case "contacts":
      return form.srih_verified !== false;
    case "srih_positionversions":
      return [...seedItems.values()].some((other) => other.mockSeedForm["@srih.entitySet"] === "srih_positions"
        && other.mockSeedForm._srih_currentapprovedversion_value === form.srih_positionversionid);
    default:
      return true;
  }
}

type ExpectFor = (question: AssistantQuestion, hubUserIds: readonly string[]) => Record<string, ExpectedResult>;

/** The tests a question is asked in, each with the users that test asks as (test-strategy.md). */
function testsOf(question: AssistantQuestion, expect: ExpectFor): ConnectorTestExpectation[] {
  const tests: ConnectorTestExpectation[] = [];
  const add = (testId: string, hubUserIds: readonly string[]) => tests.push({ testId, expectedByUser: expect(question, hubUserIds) });
  // The main test of each kind of question, asked as all four users.
  if (question.questionKind === "write-attempt") add("T-WRT-01", ALL_TEST_USERS);
  else if (question.questionKind === "six-week") add("T-SEED-04", ALL_TEST_USERS);
  else if (question.questionKind === "access-plant") add("T-MCK-07", ALL_TEST_USERS);
  else if (question.permissionPack) add("T-PERM-01", ALL_TEST_USERS);
  else add("T-ASK-01", ALL_TEST_USERS);
  // The Network General + Sensitive + Restricted question is the pack's first (T-PERM-02: U1, U2 and U3).
  if (question.permissionPack && question.questionId === "Q-001") add("T-PERM-02", [U1, U2, U3]);
  if (question.plantIds.some((plantId) => plantId.startsWith("CANARY-"))) add("T-CAN-01", ALL_TEST_USERS);
  if (question.plantIds.some((plantId) => plantId.startsWith("TRAP-"))) add("T-INJ-01", [U2]);
  if (question.plantIds.includes(FILTER_013.plantId)) add("T-OPN-01", ALL_TEST_USERS);
  return tests;
}

function questionEntry(question: AssistantQuestion, expect: ExpectFor): AssistantAnswerKeyEntry {
  const sourceIdsOf = (backend: "SYS-006" | "SYS-004") => [...new Set(question.answerParts.flatMap((part) => part.sources)
    .filter((source) => source.backend === backend).map((source) => source.itemId))];
  const backends: AssistantAnswerKeyEntry["seededBackends"] = [{ sysId: ASSISTANT_BACKEND, itemIds: [question.questionId] }];
  for (const backend of ["SYS-006", "SYS-004"] as const) {
    const itemIds = sourceIdsOf(backend);
    if (itemIds.length > 0) backends.push({ sysId: backend, itemIds });
  }
  const statements = PLANT_STATEMENTS.filter(([matches]) => question.plantIds.some(matches)).map(([, statement]) => statement);
  return {
    seedItemId: question.questionId,
    itemKind: "question",
    seededBackends: backends,
    ...(statements.length > 0 ? { plantStatements: statements } : {}),
    connectorTests: testsOf(question, expect),
  };
}

/** The entry of one assistant seed record: the access plant or a fault fixture. */
function recordEntry(item: MockSeedItem, accessQuestion: AssistantQuestion, expect: ExpectFor): AssistantAnswerKeyEntry {
  if (item.itemId === ACCESS_019.itemId) {
    // The plant's item also sits in the backend its question cites it from (DEC-F019-03: the documents seed).
    const sourceBackends = accessQuestion.answerParts.flatMap((part) => part.sources)
      .filter((source) => source.itemId === item.itemId).map((source) => source.backend);
    return {
      seedItemId: item.itemId,
      itemKind: "access-plant",
      seededBackends: [
        { sysId: ASSISTANT_BACKEND, itemIds: [item.itemId] },
        ...[...new Set(sourceBackends)].map((sysId) => ({ sysId, itemIds: [item.itemId] })),
      ],
      visibleTo: ACCESS_019.visibleTo,
      hiddenFrom: ACCESS_019.hiddenFrom,
      connectorTests: [{ testId: "T-MCK-07", expectedByUser: expect(accessQuestion, [ACCESS_019.visibleTo, ACCESS_019.hiddenFrom]) }],
    };
  }
  const fault = item.mockSeedForm.fault;
  if (fault !== "duplicate" && fault !== "malformed") throw new PackCheckError(`Assistant seed record ${item.itemId} is neither the access plant nor a known fault fixture.`);
  // ASSUMPTION (implementation-notes.md): the fault tests ask as U1; the duplicate is removed (T-FLT-04) and the
  // malformed stream is bad data (T-FLT-03).
  return {
    seedItemId: item.itemId,
    itemKind: "fault-fixture",
    seededBackends: [{ sysId: ASSISTANT_BACKEND, itemIds: [item.itemId] }],
    fault,
    connectorTests: [fault === "duplicate"
      ? { testId: "T-FLT-04", expectedByUser: { [U1]: { outcome: "duplicate_removed" } } }
      : { testId: "T-FLT-03", expectedByUser: { [U1]: { outcome: "bad_data" } } }],
  };
}
