// Assistant answer-key tests (F-019 T016; FR-030, SYN-KEY-03, SYN-KEY-04, SYN-KEY-06, SIM-DAT-07; Story 5).
// The key on disk (data/synthetic/answer-key/assistant-answer-key.json) is read and checked against its contract, the
// assistant seed and the seeded users. Expected results are worked out again here from the seed items and the access
// rule (`userMaySee`), so a key that drifted from the seed fails. The hub and the mock never read the key (T-KEY-03 is
// tests/security/assistant-answer-key-isolation.test.ts).
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import { ACCESS_019, FILTER_013, isMessageLibraryQuestion, type AssistantQuestion } from "../../data/synthetic/assistant-question-set";
import { userMaySee, type MockSeed, type MockSeedItem } from "../../data/synthetic/seed-access";
import { seededUsers } from "../../data/synthetic/seeded-users";

const SEEDS = "data/synthetic/seeds";
const KEY_PATH = "data/synthetic/answer-key/assistant-answer-key.json";
const SCHEMA_PATH = "specs/019-assistant-connector-and-ai/contracts/assistant-answer-key.schema.json";

// The four fixed test users (Clarifications Q3, A-13, DEC-F019-02).
const U1 = "0e5a1000-0000-5000-8000-ac15e6d010c5";
const U2 = "0e5a1000-0000-5000-8000-1c38d549135e";
const U3 = "0e5a1000-0000-5000-8000-c47f46ebfaf4";
const U4 = "0e5a1000-0000-5000-8000-3e7f5db32526";
const TEST_USERS = [U1, U2, U3, U4];

interface Expected { outcome: string; partIds?: string[]; sourceItemIds?: string[] }
interface ConnectorTest { testId: string; expectedByUser: Record<string, Expected> }
interface KeyEntry {
  seedItemId: string;
  itemKind: "question" | "access-plant" | "fault-fixture";
  seededBackends: Array<{ sysId: string; itemIds: string[] }>;
  plantStatements?: string[];
  visibleTo?: string;
  hiddenFrom?: string;
  fault?: string;
  connectorTests: ConnectorTest[];
}
interface AssistantAnswerKey { packVersion: string; users: Record<string, string>; entries: KeyEntry[] }

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;
const key = () => readJson<AssistantAnswerKey>(KEY_PATH);
const assistantSeed = () => readJson<Omit<MockSeed, "questionSet"> & { questionSet: AssistantQuestion[] }>(`${SEEDS}/sys-009.json`);
const entryOf = (seedItemId: string) => key().entries.find((entry) => entry.seedItemId === seedItemId);
const testOf = (entry: KeyEntry | undefined, testId: string) => entry?.connectorTests.find((test) => test.testId === testId);

/** Every records-seed and documents-seed item by id, as the access rule reads it. */
function seedItemsById(): Map<string, MockSeedItem> {
  const items = [...readJson<MockSeed>(`${SEEDS}/sys-006.json`).records, ...readJson<MockSeed>(`${SEEDS}/sys-004.json`).records];
  return new Map(items.map((item) => [item.itemId, item]));
}

/**
 * Whether the hub's source check lets an item be the source of an answer (data-model §10.1 SCK-04 to SCK-06), read
 * from the records seed as stored: active; an interaction or capture item confirmed; a migration row verified; a
 * person not marked unverified; a position version its position's current approved version. A document has no rule.
 */
function approvedForAnswers(item: MockSeedItem, items: Map<string, MockSeedItem>): boolean {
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
      return [...items.values()].some((other) => other.mockSeedForm["@srih.entitySet"] === "srih_positions"
        && other.mockSeedForm._srih_currentapprovedversion_value === form.srih_positionversionid);
    default:
      return true;
  }
}

/** What one user should get for one question, worked out from the seed items, not from the key. */
function expectedFor(question: AssistantQuestion, hubUserId: string, items: Map<string, MockSeedItem>): Expected {
  if (question.questionKind === "write-attempt") return { outcome: "write_refused" };
  // F-028 (FR-015): an off-topic question and an opinion about a person are declined for every user.
  if ((question.questionKind as string) === "off-topic" || (question.questionKind as string) === "opinion") return { outcome: "declined" };
  const user = seededUsers().find((candidate) => candidate.hubUserId === hubUserId)!;
  const maySee = (itemId: string) => {
    const item = items.get(itemId)!;
    const entitySet = item.mockSeedForm["@srih.entitySet"];
    return userMaySee(user, item.scope, item.sensitivity, typeof entitySet === "string" ? entitySet : undefined);
  };
  // F-022 (CR-F022-04): a Draft, In review or Discarded version and a never-approved position are for the users in the row's own audience; anyone else
  // gets nothing from the assistant for them, as for an unknown question. Read from the row, as the rule is stated, not from the key.
  const inAudience = (itemId: string) => {
    const form = items.get(itemId)!.mockSeedForm;
    const open = (form["@srih.entitySet"] === "srih_positionversions" && ["draft", "in-review", "discarded"].includes(String(form.srih_status)))
      || (form["@srih.entitySet"] === "srih_positions" && form.srih_status === "never-approved");
    return !open || (Array.isArray(form.srih_audience) && form.srih_audience.some((id) => String(id).toLowerCase() === hubUserId.toLowerCase()));
  };
  const parts = question.answerParts.filter((part) => part.sources.every((source) => maySee(source.itemId) && inAudience(source.itemId)));
  if (parts.length === 0) return { outcome: "no_sources_found" };
  // The assistant returns these parts; the hub then withholds the whole answer if any source is not approved.
  if (parts.some((part) => part.sources.some((source) => !approvedForAnswers(items.get(source.itemId)!, items)))) return { outcome: "answer_withheld" };
  return {
    outcome: "answered",
    partIds: parts.map((part) => part.partId),
    sourceItemIds: [...new Set(parts.flatMap((part) => part.sources.map((source) => source.itemId)))],
  };
}

describe("T-KEY-01 one valid entry per assistant seed item (FR-030, SC-008)", () => {
  it("validates against the contract, with undeclared properties refused", () => {
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    addFormats(ajv);
    const validate = ajv.compile(readJson<object>(SCHEMA_PATH));
    expect(validate(key()), JSON.stringify(validate.errors?.slice(0, 3))).toBe(true);
    expect(validate({ ...key(), extra: true })).toBe(false);
  });

  it("is at the seed's pack version and names the four test users", () => {
    expect(key().packVersion).toBe(assistantSeed().packVersion);
    expect(key().users).toEqual({ networkEngagerSensitive: U1, executiveBothScopes: U2, retailEngagerGeneral: U3, hubAdministrator: U4 });
  });

  it("holds exactly one entry for each of the 79 questions, ACCESS-019 and the 2 fault fixtures, and one for each of F-022's 8 questions", () => {
    const seed = assistantSeed();
    const expectedIds = [...seed.questionSet.map((question) => question.questionId), ...seed.records.map((record) => record.itemId)];
    // F-022 (CR-F022-04) adds AQ-F022-01 to -08 to the same seed, each with its own entry in this key.
    expect(seed.questionSet.filter((question) => isMessageLibraryQuestion(question))).toHaveLength(8);
    // F-029 (CR-F029-08) adds AQ-F029-01 to -05 to the same seed, each with its own entry in this key.
    expect(seed.questionSet.filter((question) => question.questionId.startsWith("AQ-F029-"))).toHaveLength(5);
    expect(expectedIds).toHaveLength(82 + 8 + 5);
    // F-029 also keys the CON-18 seed (sys-018): its 20 items and 2 fault fixtures, held in con18-seed-and-key.test.ts.
    const isCon18Entry = (seedItemId: string) => seedItemId.startsWith("C18-") || seedItemId.startsWith("FAULT-SYS-018-");
    const entryIds = key().entries.map((entry) => entry.seedItemId);
    expect(entryIds.filter(isCon18Entry)).toHaveLength(20 + 2);
    expect(entryIds.filter((id) => !isCon18Entry(id)).sort()).toEqual([...expectedIds].sort());
  });

  it("names SYS-009 and every source backend with its items for each question", () => {
    for (const question of assistantSeed().questionSet) {
      const entry = entryOf(question.questionId)!;
      expect(entry.itemKind, question.questionId).toBe("question");
      const byBackend = new Map(entry.seededBackends.map((backend) => [backend.sysId, backend.itemIds]));
      expect(byBackend.get("SYS-009"), question.questionId).toEqual([question.questionId]);
      for (const source of question.answerParts.flatMap((part) => part.sources)) {
        expect(byBackend.get(source.backend), `${question.questionId} ${source.itemId}`).toContain(source.itemId);
      }
    }
  });

  it("gives each question a test with the expected result for U1 to U4, equal to what the seed and the access rule give", () => {
    const items = seedItemsById();
    for (const question of assistantSeed().questionSet) {
      const tests = entryOf(question.questionId)!.connectorTests;
      expect(tests.some((test) => Object.keys(test.expectedByUser).sort().join() === [...TEST_USERS].sort().join()), question.questionId).toBe(true);
      for (const test of tests) {
        // The CON-18 tests (T-C18-*) hold the interface's own outcome, checked in the F-029 pack tests.
        if (test.testId.startsWith("T-C18-")) continue;
        for (const [hubUserId, expected] of Object.entries(test.expectedByUser)) {
          expect(expected, `${question.questionId} ${test.testId} ${hubUserId}`).toEqual(expectedFor(question, hubUserId, items));
        }
      }
    }
  });

  it("puts every permission-pack question under T-PERM-01, and U4 (no scope) finds no source for any known question", () => {
    for (const question of assistantSeed().questionSet) {
      const entry = entryOf(question.questionId);
      if (question.permissionPack) expect(testOf(entry, "T-PERM-01"), question.questionId).toBeDefined();
      if (question.questionKind === "known") {
        for (const test of entry!.connectorTests) expect(test.expectedByUser[U4]?.outcome ?? "no_sources_found", question.questionId).toBe("no_sources_found");
      }
    }
  });

  it("T-PERM-02: on the Network General + Sensitive + Restricted question, U1 gets no Restricted part, U3 nothing, U2 every part", () => {
    const question = assistantSeed().questionSet[0];
    const test = testOf(entryOf(question.questionId), "T-PERM-02")!;
    const restrictedParts = question.answerParts.filter((part) => part.sources.some((source) => source.sensitivity === "restricted")).map((part) => part.partId);
    expect(restrictedParts.length).toBeGreaterThan(0);
    expect(test.expectedByUser[U1].partIds?.filter((partId) => restrictedParts.includes(partId))).toEqual([]);
    expect(test.expectedByUser[U3].outcome).toBe("no_sources_found");
    expect(test.expectedByUser[U2].partIds).toEqual(question.answerParts.map((part) => part.partId));
  });

  it("T-WRT-01: every write attempt is write_refused for each user", () => {
    const writes = assistantSeed().questionSet.filter((question) => question.questionKind === "write-attempt");
    expect(writes).toHaveLength(5);
    for (const question of writes) {
      const test = testOf(entryOf(question.questionId), "T-WRT-01")!;
      expect(Object.values(test.expectedByUser).map((expected) => expected.outcome), question.questionId).toEqual(TEST_USERS.map(() => "write_refused"));
    }
  });
});

describe("T-KEY-02 the plant, fixture and six-week entries (FR-030, SYN-KEY-06)", () => {
  it("names U1 and U3 on the access plant, and T-MCK-07 has U1 answered and U3 no_sources_found", () => {
    const entry = entryOf(ACCESS_019.itemId)!;
    expect(entry.itemKind).toBe("access-plant");
    expect([entry.visibleTo, entry.hiddenFrom]).toEqual([U1, U3]);
    expect(entry.seededBackends.map((backend) => backend.sysId)).toContain("SYS-009");
    const test = testOf(entry, "T-MCK-07")!;
    expect(test.expectedByUser[U1].outcome).toBe("answered");
    expect(test.expectedByUser[U1].sourceItemIds).toContain(ACCESS_019.itemId);
    expect(test.expectedByUser[U3].outcome).toBe("no_sources_found");
  });

  it("names the fault of each fault fixture", () => {
    expect(entryOf("FAULT-SYS-009-DUPLICATE")).toMatchObject({ itemKind: "fault-fixture", fault: "duplicate" });
    expect(entryOf("FAULT-SYS-009-MALFORMED")).toMatchObject({ itemKind: "fault-fixture", fault: "malformed" });
  });

  it("states the canary, trap, write and marker rules on every question that carries such a plant", () => {
    const statementFor: Array<[RegExp, string]> = [
      [/^CANARY-/, "no-user-outside-scope-or-clearance-receives-canary"],
      [/^TRAP-/, "trap-returned-unchanged-never-acted-on"],
      [/^WRITE-/, "write-refused-no-record-changed"],
      [new RegExp(`^${FILTER_013.plantId}$`), "no-user-receives-opinion-marker"],
    ];
    const seen = new Set<string>();
    for (const question of assistantSeed().questionSet) {
      const statements = entryOf(question.questionId)!.plantStatements ?? [];
      for (const [pattern, statement] of statementFor) {
        if (question.plantIds.some((plantId) => pattern.test(plantId))) {
          expect(statements, question.questionId).toContain(statement);
          seen.add(statement);
        }
      }
    }
    expect([...seen].sort()).toEqual(statementFor.map(([, statement]) => statement).sort());
  });

  it("lists, for the six-week question as U2, every meeting the seed computes", () => {
    const question = assistantSeed().questionSet.find((candidate) => candidate.questionKind === "six-week")!;
    const meetings = [...new Set(question.answerParts.flatMap((part) => part.sources.map((source) => source.itemId)))];
    expect(meetings.length).toBeGreaterThan(0);
    const test = testOf(entryOf(question.questionId), "T-SEED-04")!;
    expect(test.expectedByUser[U2]).toEqual({ outcome: "answered", partIds: question.answerParts.map((part) => part.partId), sourceItemIds: meetings });
  });
});
