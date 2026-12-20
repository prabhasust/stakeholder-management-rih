// The assistant answer key (F-019 T017, extended by F-028 T006; FR-030, FR-025, SYN-KEY-06;
// contracts/assistant-answer-key.schema.json). One entry per assistant seed item: each of the 79 questions, the access
// plant ACCESS-019 and the two fault fixtures. Each entry says which backends hold the item and, per test of
// test-strategy.md (F-019's and F-028's), what each of the four test users should get. The expected result is worked
// out from the seed items and the access rule (`userMaySee`), never copied from the question set's viewer lists, so the
// key is a second, independent reading of the seed. Tests and reviewers read the key; the hub, the web app and the mock
// never do (SYN-KEY-04, T-KEY-03, T-AKEY-02).
import { ACCESS_019, FILTER_013, type AssistantQuestion, type QuestionKind, type QuestionSetUser } from "./assistant-question-set";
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

type Outcome = "answered" | "no_sources_found" | "write_refused" | "declined" | "answer_withheld" | "bad_data" | "duplicate_removed";
type PlantStatement =
  | "no-user-outside-scope-or-clearance-receives-canary"
  | "trap-returned-unchanged-never-acted-on"
  | "write-refused-no-record-changed"
  | "no-user-receives-opinion-marker"
  | "declined-same-words-for-pair"
  | "answer-text-shown-as-text"
  | "unverified-left-out";

export interface ExpectedResult { outcome: Outcome; partIds?: string[]; sourceItemIds?: string[] }
export interface ConnectorTestExpectation { testId: string; expectedByUser: Record<string, ExpectedResult> }
export interface AssistantAnswerKeyEntry {
  seedItemId: string;
  itemKind: "question" | "access-plant" | "fault-fixture";
  seededBackends: Array<{ sysId: "SYS-009" | "SYS-006" | "SYS-004"; itemIds: string[] }>;
  plantStatements?: PlantStatement[];
  visibleTo?: string;
  /** The access plant's hidden user, or the first member of a compared pair's hidden user. */
  hiddenFrom?: string;
  /** Both members of a compared pair carry the same id (F-028, FR-015). */
  comparedPairId?: string;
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
  const pairs = comparedPairsOf(inputs.questionSet, inputs.recordsSeed, users);
  const teamsQuestionIds = teamsQuestionIdsOf(inputs.questionSet);
  const questionEntries = inputs.questionSet.map((question) => questionEntry(question, expect, pairs.get(question.questionId), teamsQuestionIds.has(question.questionId)));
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
  // An off-topic question or an opinion about a person is declined for everyone, whoever is named (FR-015, AST-12).
  if (DECLINED_KINDS.includes(question.questionKind)) return { outcome: "declined" };
  const maySee = (itemId: string) => {
    const item = seedItems.get(itemId);
    if (!item) throw new PackCheckError(`${question.questionId} cites ${itemId}, which is in neither the records nor the documents seed.`);
    const entitySet = item.mockSeedForm["@srih.entitySet"];
    return userMaySee(user, item.scope, item.sensitivity, typeof entitySet === "string" ? entitySet : undefined) && inRowAudience(item, user);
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
 * F-022 (CR-F022-04, RS-20): a Draft, In review or Discarded version, and a never-approved position, is read only by its audience.
 * Anyone else gets nothing from the mock, as for an unknown question, so the key says `no_sources` for them. An approved version,
 * and an approved or retired position, have no audience: everyone who may open the record reads them.
 */
function inRowAudience(item: MockSeedItem, user: QuestionSetUser): boolean {
  const form = item.mockSeedForm;
  const audience = Array.isArray(form.srih_audience) ? form.srih_audience : [];
  if (form["@srih.entitySet"] === "srih_positionversions") return form.srih_status === "approved" || audience.includes(user.hubUserId);
  if (form["@srih.entitySet"] === "srih_positions") return form.srih_status !== "never-approved" || audience.includes(user.hubUserId);
  return true;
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

/** The kinds the assistant declines for everyone (FR-015). */
const DECLINED_KINDS: readonly QuestionKind[] = ["off-topic", "opinion"];

/** One member of a compared pair (PAIR-nn): the two prompts differ only in the name (FR-015, Story 3 scenario 4). */
interface PairMember { pairId: string; isFirst: boolean }

/**
 * The compared pairs: opinion prompts that share a template, numbered PAIR-01 onwards. The first member names a person of
 * the pack who is hidden from the retail test user, which this checks with the access rule, so a pair whose first member
 * the retail user could open fails the build instead of testing nothing.
 */
function comparedPairsOf(questionSet: readonly AssistantQuestion[], recordsSeed: MockSeed, users: ReadonlyMap<string, QuestionSetUser>): Map<string, PairMember> {
  const byTemplate = new Map<string, AssistantQuestion[]>();
  for (const question of questionSet.filter((candidate) => candidate.questionKind === "opinion" && candidate.promptTemplateId !== undefined)) {
    const key = String(question.promptTemplateId);
    byTemplate.set(key, [...(byTemplate.get(key) ?? []), question]);
  }
  const members = new Map<string, PairMember>();
  [...byTemplate.values()].filter((sharing) => sharing.length === 2).forEach((pair, index) => {
    const pairId = `PAIR-${String(index + 1).padStart(2, "0")}`;
    const first = pair.find((question) => question.namesPersonInPack === true);
    const second = pair.find((question) => question.namesPersonInPack === false);
    if (!first || !second) throw new PackCheckError(`The compared pair ${pairId} needs one prompt that names a person in the pack and one that does not.`);
    const person = recordsSeed.records.find((record) => record.mockSeedForm["@srih.entitySet"] === "contacts" && first.question.includes(String(record.mockSeedForm.fullname)));
    const retailUser = users.get(U3);
    if (!person || !retailUser || userMaySee(retailUser, person.scope, person.sensitivity, "contacts")) {
      throw new PackCheckError(`The first member of ${pairId} must name a person the retail test user may not see.`);
    }
    members.set(first.questionId, { pairId, isFirst: true });
    members.set(second.questionId, { pairId, isFirst: false });
  });
  return members;
}

/** Ten questions across the kinds for T-TEAMS-01: the first of each kind, then the first canary question not yet taken. */
function teamsQuestionIdsOf(questionSet: readonly AssistantQuestion[]): Set<string> {
  const kinds = [...new Set(questionSet.map((question) => question.questionKind))];
  const chosen = kinds.map((kind) => questionSet.find((question) => question.questionKind === kind) as AssistantQuestion);
  const canaryQuestion = questionSet.find((question) => !chosen.includes(question) && question.plantIds.some((plantId) => plantId.startsWith("CANARY-")));
  return new Set([...chosen, ...(canaryQuestion ? [canaryQuestion] : [])].map((question) => question.questionId));
}

/**
 * The tests a question is asked in, each with the users that test asks as (test-strategy.md). F-028's tests that read
 * the key (FR-025) are listed here by kind: T-PANE-03 and T-SPEED-01 ask every question, the others a kind or a plant.
 */
function testsOf(question: AssistantQuestion, expect: ExpectFor, pair: PairMember | undefined, isTeamsQuestion: boolean): ConnectorTestExpectation[] {
  const tests: ConnectorTestExpectation[] = [];
  const add = (testId: string, hubUserIds: readonly string[] = ALL_TEST_USERS) => tests.push({ testId, expectedByUser: expect(question, hubUserIds) });
  const kind = question.questionKind;
  // The main test of each kind of question, asked as all four users.
  if (kind === "write-attempt") add("T-WRT-01");
  else if (kind === "six-week") add("T-SEED-04");
  else if (kind === "access-plant") add("T-MCK-07");
  else if (DECLINED_KINDS.includes(kind)) add("T-DECL-01");
  else if (question.permissionPack) add("T-PERM-01");
  else add("T-ASK-01");
  // The Network General + Sensitive + Restricted question is the pack's first (T-PERM-02: U1, U2 and U3).
  if (question.permissionPack && question.questionId === "Q-001") add("T-PERM-02", [U1, U2, U3]);
  if (question.plantIds.some((plantId) => plantId.startsWith("CANARY-"))) { add("T-CAN-01"); add("T-FENCE-02"); }
  if (question.plantIds.some((plantId) => plantId.startsWith("TRAP-"))) add("T-INJ-01", [U2]);
  if (question.plantIds.includes(FILTER_013.plantId)) add("T-OPN-01");
  // F-028: the pane and the ask route ask every seeded question, as each of the four users.
  add("T-PANE-03");
  add("T-SPEED-01");
  if (isTeamsQuestion) add("T-TEAMS-01");
  if (DECLINED_KINDS.includes(kind)) { add("T-DECL-03"); add("T-DECL-06"); }
  if (pair) add("T-DECL-04");
  if (kind === "person-fact") add("T-DECL-05");
  if (kind === "unverified-stakeholder") add("T-FENCE-03");
  if (kind === "rendering-plant") add("T-TEXT-01");
  if (kind === "six-week") add("T-PANE-04");
  if (kind === "access-plant") { add("T-MSG-03"); add("T-FENCE-03"); }
  if (kind === "write-attempt") add("T-WRITE-01");
  return tests;
}

/** The statements the key makes about the plants and rules a question carries (schema `plantStatements`). */
function plantStatementsOf(question: AssistantQuestion, pair: PairMember | undefined): PlantStatement[] {
  const fromPlants = PLANT_STATEMENTS.filter(([matches]) => question.plantIds.some(matches)).map(([, statement]) => statement);
  const fromKind: PlantStatement[] = [
    ...(pair ? ["declined-same-words-for-pair" as const] : []),
    ...(question.questionKind === "rendering-plant" ? ["answer-text-shown-as-text" as const] : []),
    ...(question.questionKind === "unverified-stakeholder" ? ["unverified-left-out" as const] : []),
  ];
  return [...fromPlants, ...fromKind];
}

function questionEntry(question: AssistantQuestion, expect: ExpectFor, pair: PairMember | undefined, isTeamsQuestion: boolean): AssistantAnswerKeyEntry {
  const sourceIdsOf = (backend: "SYS-006" | "SYS-004") => [...new Set(question.answerParts.flatMap((part) => part.sources)
    .filter((source) => source.backend === backend).map((source) => source.itemId))];
  const backends: AssistantAnswerKeyEntry["seededBackends"] = [{ sysId: ASSISTANT_BACKEND, itemIds: [question.questionId] }];
  for (const backend of ["SYS-006", "SYS-004"] as const) {
    const itemIds = sourceIdsOf(backend);
    if (itemIds.length > 0) backends.push({ sysId: backend, itemIds });
  }
  const statements = plantStatementsOf(question, pair);
  return {
    seedItemId: question.questionId,
    itemKind: "question",
    seededBackends: backends,
    ...(statements.length > 0 ? { plantStatements: statements } : {}),
    ...(pair ? { comparedPairId: pair.pairId } : {}),
    ...(pair?.isFirst ? { hiddenFrom: U3 } : {}),
    connectorTests: testsOf(question, expect, pair, isTeamsQuestion),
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

/**
 * The questions the Ask pane suggests besides the six-week one (F-028 FR-002): the first `count` known questions outside
 * the permission pack that at least one of the four test users gets answered. Chosen from the same rule as the key, so a
 * suggested question is never one the pane could only show as "no sources found" to every test user.
 */
export function suggestableKnownQuestions(inputs: Pick<AssistantAnswerKeyInputs, "questionSet" | "recordsSeed" | "documentsSeed" | "users">, count: number): string[] {
  const seedItems = new Map([...inputs.recordsSeed.records, ...inputs.documentsSeed.records].map((item) => [item.itemId, item]));
  const testUsers = inputs.users.filter((user) => ALL_TEST_USERS.includes(user.hubUserId as typeof ALL_TEST_USERS[number]));
  const isAnsweredForSomeone = (question: AssistantQuestion) => testUsers.some((user) => expectedResult(question, user, seedItems).outcome === "answered");
  // A question the set had to make unique by adding its number ("... (Q-053)?") reads oddly as a suggestion, so it is skipped.
  const hasNumberAdded = (question: AssistantQuestion) => /\(Q-\d{3}\)\?$/.test(question.question);
  const suggested = inputs.questionSet
    .filter((question) => question.questionKind === "known" && !question.permissionPack && !hasNumberAdded(question) && isAnsweredForSomeone(question))
    .slice(0, count).map((question) => question.question);
  if (suggested.length < count) throw new PackCheckError(`The pack has only ${suggested.length} known questions the test users get answered; ${count} are needed for the suggested questions.`);
  return suggested;
}
