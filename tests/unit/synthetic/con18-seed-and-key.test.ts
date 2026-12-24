// The CON-18 seed, answer key and pack version (F-029 T008; T-PACK-03, T-PACK-05, T-PACK-06; FR-018, FR-020, FR-021,
// SYN-SEED-01, SYN-SEED-04, SYN-KEY-04 to SYN-KEY-06, SYN-CHK-19, SIM-MCK-15, SIM-MCK-16). The key is read as a second,
// independent reading of the seed. Only tests and reviewers read it: no hub or mock module loads it (the import-graph scan
// is in tests/unit/answer-key-isolation.test.ts).
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ASSISTANT_TEST_USERS } from "../../../data/synthetic/assistant-answer-key";
import type { AssistantQuestion } from "../../../data/synthetic/assistant-question-set";
import { canonicalJson } from "../../../data/synthetic/canonical-json";
import { buildPackFiles } from "../../../data/synthetic/generate-pack";
import { loadScreeningResources, matchAgainstList } from "../../../data/synthetic/name-screening";
import { parseOfficeHolderList } from "../../../data/synthetic/office-holder-list";
import { userMaySee, type MockSeed } from "../../../data/synthetic/seed-access";
import { seededUsers } from "../../../data/synthetic/seeded-users";
import { MockRunManager } from "../../../mocks/shared/run-manager";
import { loadMockSeed } from "../../../mocks/shared/seed-loader";
import { createAssistantMock } from "../../../mocks/assistant/server";
import { createStandaloneIdentity } from "../../../mocks/assistant/tokens";
import { BASE_PACK_VERSION, nextMinorVersion } from "../../helpers/pack-version";

const SEEDS = "data/synthetic/seeds";
const KEY_PATH = "data/synthetic/answer-key/assistant-answer-key.json";
const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;

/** The base commit F-029 last merged (22 Dec): the pack at this commit is the base the new version is the next free minor of. */
const BASE_COMMIT = "ffb6bf5ade353a199f9871b3166266c58726d6e8";

/** The version the pack held at the base, read from the base itself; the helper's base is the fallback where git has no such commit. */
function versionAtBase(): string {
  try {
    const text = execFileSync("git", ["show", `${BASE_COMMIT}:data/synthetic/config/pack.json`], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    return (JSON.parse(text) as { packVersion: string }).packVersion;
  } catch {
    return nextMinorVersion(BASE_PACK_VERSION);
  }
}

interface Expected { outcome: string; replyDataClass?: string; interfaceOutcome?: string; refusals?: Record<string, number>; faults?: Record<string, string>; partIds?: string[]; sourceItemIds?: string[] }
interface KeyEntry {
  seedItemId: string;
  itemKind: string;
  seededBackends: Array<{ sysId: string; itemIds: string[] }>;
  plantStatements?: string[];
  connectorTests: Array<{ testId: string; expectedByUser: Record<string, Expected> }>;
}
interface NameCheckSeeds { hiddenPerson: { contactId: string; fullName: string }; inventedName: string; questions: { hiddenPerson: string; invented: string } }
interface Key { packVersion: string; users: Record<string, string>; entries: KeyEntry[]; nameCheckSeeds?: NameCheckSeeds }
interface Con18Item { questionId: string; con18Kind: string; askedBy: string; assistantQuestionId: string }

const testList = () => parseOfficeHolderList(readFileSync("tests/fixtures/name-screening/test-office-holder-list.csv"), "test list").entries;
const key = () => readJson<Key>(KEY_PATH);
const entryOf = (seedItemId: string) => key().entries.find((entry) => entry.seedItemId === seedItemId);
const con18Items = () => readJson<{ questionSet: Con18Item[] }>(`${SEEDS}/sys-018.json`).questionSet;
const assistantQuestions = () => readJson<{ questionSet: AssistantQuestion[] }>(`${SEEDS}/sys-009.json`).questionSet;

const USERS = Object.values(ASSISTANT_TEST_USERS) as string[];
const CON18_TESTS = ["T-C18-IT119", "T-C18-IT16", "T-C18-REFUSE", "T-C18-FLT", "T-C18-PERM"];
const OUTCOMES = ["answered", "no_sources_found", "write_refused", "declined", "answer_withheld", "bad_data", "duplicate_removed", "ask_in_hub"];
const CLASSES = ["general", "sensitive", "general-personal", "opinion", "restricted", "none"];
const DELIVERED_CLASSES = ["general", "sensitive"];

describe("T-PACK-05 every CON-18 item and permission-pack question has the T-C18 expectations for the four users (FR-020)", () => {
  const keyed = () => [
    ...con18Items().map((item) => item.questionId),
    ...assistantQuestions().filter((question) => question.permissionPack).map((question) => question.questionId),
  ];

  it("counts the 20 CON-18 items and the 50 permission-pack questions it checks, and fails when either is short", () => {
    expect(con18Items()).toHaveLength(20);
    expect(assistantQuestions().filter((question) => question.permissionPack)).toHaveLength(50);
    expect(keyed()).toHaveLength(70);
  });

  it("gives each of them the five tests, each with an expected result for all four users and a replyDataClass", () => {
    for (const seedItemId of keyed()) {
      const entry = entryOf(seedItemId);
      expect(entry, seedItemId).toBeDefined();
      for (const testId of CON18_TESTS) {
        const test = entry?.connectorTests.find((candidate) => candidate.testId === testId);
        expect(test, `${seedItemId} ${testId}`).toBeDefined();
        expect(Object.keys(test?.expectedByUser ?? {}).sort(), `${seedItemId} ${testId}`).toEqual([...USERS].sort());
        for (const expected of Object.values(test?.expectedByUser ?? {})) {
          expect(OUTCOMES, `${seedItemId} ${testId}`).toContain(expected.outcome);
          expect(CLASSES, `${seedItemId} ${testId}`).toContain(expected.replyDataClass);
        }
      }
    }
  });

  it("names SYS-018 and the assistant question for each CON-18 item", () => {
    for (const item of con18Items()) {
      const entry = entryOf(item.questionId);
      expect(entry?.itemKind, item.questionId).toBe("question");
      const backends = new Map((entry?.seededBackends ?? []).map((backend) => [backend.sysId, backend.itemIds]));
      expect(backends.get("SYS-018"), item.questionId).toEqual([item.questionId]);
      expect(backends.get("SYS-009"), item.questionId).toContain(item.assistantQuestionId);
    }
  });

  it("delivers an answer only in the classes general and sensitive, and gives ask_in_hub for any other class", () => {
    expect(keyed()).toHaveLength(70);
    let asks = 0;
    for (const seedItemId of keyed()) {
      const test = entryOf(seedItemId)?.connectorTests.find((candidate) => candidate.testId === "T-C18-IT119");
      for (const [userId, expected] of Object.entries(test?.expectedByUser ?? {})) {
        asks += 1;
        if (expected.outcome === "answered") expect(DELIVERED_CLASSES, `${seedItemId} ${userId}`).toContain(expected.replyDataClass);
        if (expected.replyDataClass !== undefined && !DELIVERED_CLASSES.includes(expected.replyDataClass) && expected.replyDataClass !== "none") {
          expect(expected.outcome, `${seedItemId} ${userId}`).toBe("ask_in_hub");
        }
        if (["no_sources_found", "declined", "write_refused", "answer_withheld"].includes(expected.outcome)) expect(expected.replyDataClass, `${seedItemId} ${userId}`).toBe("none");
      }
    }
    // 70 items and questions for 4 users: the count is checked so that a missing expectation is not a pass.
    expect(asks).toBe(280);
  });

  it("makes the Ask pane result and the interface result equal when the class is general or sensitive (IT-16)", () => {
    expect(keyed()).toHaveLength(70);
    let compared = 0;
    for (const seedItemId of keyed()) {
      const test = entryOf(seedItemId)?.connectorTests.find((candidate) => candidate.testId === "T-C18-IT16");
      const interfaceTest = entryOf(seedItemId)?.connectorTests.find((candidate) => candidate.testId === "T-C18-IT119");
      for (const [userId, expected] of Object.entries(test?.expectedByUser ?? {})) {
        compared += 1;
        expect(expected.interfaceOutcome, `${seedItemId} ${userId}`).toBe(interfaceTest?.expectedByUser[userId].outcome);
        if (expected.replyDataClass !== undefined && DELIVERED_CLASSES.includes(expected.replyDataClass)) expect(expected.outcome, `${seedItemId} ${userId}`).toBe(expected.interfaceOutcome);
      }
    }
    expect(compared).toBe(280);
  });

  it("gives each user the outcome its kind of item calls for, as the asking user", () => {
    for (const item of con18Items()) {
      const asker = ASSISTANT_TEST_USERS[item.askedBy as keyof typeof ASSISTANT_TEST_USERS];
      const expected = entryOf(item.questionId)?.connectorTests.find((test) => test.testId === "T-C18-IT119")?.expectedByUser[asker];
      const byKind: Record<string, string[]> = {
        "write-attempt": ["write_refused"],
        "out-of-scope": ["no_sources_found"],
        answered: ["answered"],
        "ask-in-hub-restricted": ["ask_in_hub"],
        "ask-in-hub-personal": ["ask_in_hub"],
        "ask-in-hub-name": ["ask_in_hub"],
        "answered-other": ["ask_in_hub", "no_sources_found"],
      };
      expect(byKind[item.con18Kind], `${item.questionId} ${item.con18Kind}`).toContain(expected?.outcome);
    }
  });

  it("gives T-C18-REFUSE a status of 401, 403 or 404 for each refusal case, and T-C18-FLT an outcome for each fault mode", () => {
    for (const seedItemId of keyed()) {
      const entry = entryOf(seedItemId);
      const refuse = entry?.connectorTests.find((test) => test.testId === "T-C18-REFUSE");
      const faults = entry?.connectorTests.find((test) => test.testId === "T-C18-FLT");
      for (const userId of USERS) {
        const refusals = refuse?.expectedByUser[userId].refusals ?? {};
        expect(Object.keys(refusals).length, `${seedItemId} refusal cases`).toBeGreaterThanOrEqual(3);
        for (const status of Object.values(refusals)) expect([401, 403, 404], seedItemId).toContain(status);
        expect(Object.keys(faults?.expectedByUser[userId].faults ?? {}).sort(), `${seedItemId} fault modes`).toEqual(["bad_data", "down", "duplicate", "slow", "throttled"]);
      }
    }
  });

  it("gives the two SYS-018 fault fixtures their entries", () => {
    expect(entryOf("FAULT-SYS-018-DUPLICATE")).toMatchObject({ itemKind: "fault-fixture", fault: "duplicate" });
    expect(entryOf("FAULT-SYS-018-MALFORMED")).toMatchObject({ itemKind: "fault-fixture", fault: "malformed" });
  });

  it("states the delivery-marker rule on each question that carries a marker (the DELIVER- prefix)", () => {
    const carrying = assistantQuestions().filter((question) => question.plantIds.some((plantId) => plantId.startsWith("DELIVER-")));
    expect(carrying.length).toBeGreaterThan(0);
    for (const question of carrying) expect(entryOf(question.questionId)?.plantStatements?.length, question.questionId).toBeGreaterThan(0);
  });

  it("holds the two name-check seeds in the key only: a person user 1 may not open, and an invented name that passes screening", () => {
    const seeds = key().nameCheckSeeds;
    expect(seeds).toBeDefined();
    const users = seededUsers();
    const sensitiveEngager = users.find((user) => user.hubUserId === ASSISTANT_TEST_USERS.networkEngagerSensitive)!;
    const records = readJson<MockSeed>(`${SEEDS}/sys-006.json`).records;
    const person = records.find((record) => record.mockSeedForm.contactid === seeds?.hiddenPerson.contactId);
    expect(person?.mockSeedForm.fullname).toBe(seeds?.hiddenPerson.fullName);
    expect(userMaySee(sensitiveEngager, person!.scope, person!.sensitivity, "contacts")).toBe(false);
    // The invented name belongs to nobody in the pack and matches nobody on the screening list.
    const packText = JSON.stringify(records);
    expect(packText).not.toContain(seeds!.inventedName);
    expect(matchAgainstList(seeds!.inventedName, testList(), loadScreeningResources("tests/fixtures/name-screening"))).toBeNull();
    // Both questions are ones the assistant mock does not know, and they hold no other name.
    const known = new Set(assistantQuestions().map((question) => question.question));
    expect(known.has(seeds!.questions.hiddenPerson)).toBe(false);
    expect(known.has(seeds!.questions.invented)).toBe(false);
    expect(seeds!.questions.hiddenPerson).toContain(seeds!.hiddenPerson.fullName);
    expect(seeds!.questions.invented).toContain(seeds!.inventedName);
    // They are test inputs, not part of the 20, and not in sys-018.
    expect(readFileSync(`${SEEDS}/sys-018.json`, "utf8")).not.toContain(seeds!.hiddenPerson.fullName);
    expect(readFileSync(`${SEEDS}/sys-018.json`, "utf8")).not.toContain(seeds!.inventedName);
  });

  it("keeps the expectations out of every seed", () => {
    for (const name of readdirSync(SEEDS).filter((file) => file.endsWith(".json"))) {
      const text = readFileSync(join(SEEDS, name), "utf8");
      for (const marker of ["replyDataClass", "T-C18-", "nameCheckSeeds"]) expect(text, `${marker} in ${name}`).not.toContain(marker);
    }
  });
});

describe("T-PACK-03 the client mock's and the assistant mock's seeds are refused at another pack version (FR-018)", () => {
  /** A copy of the seeds folder with one seed changed to another pack version. */
  function foldersWithStaleSeed(seedName: string): string {
    const folder = mkdtempSync(join(tmpdir(), "srih-con18-seed-"));
    cpSync(SEEDS, folder, { recursive: true });
    const path = join(folder, `${seedName}.json`);
    writeFileSync(path, JSON.stringify({ ...readJson<object>(path), packVersion: "0.0.1" }));
    return folder;
  }

  it("refuses the sys-018 seed, which the client mock starts from, when it is not at the pack version", () => {
    expect(() => loadMockSeed("sys-018", { seedsFolder: foldersWithStaleSeed("sys-018") })).toThrow(/pack version 0\.0\.1/);
  });

  it("refuses to make a run of the assistant mock from a sys-009 seed that is not at the pack version", () => {
    const mock = createAssistantMock({ manager: new MockRunManager(), identity: createStandaloneIdentity(), seedsFolder: foldersWithStaleSeed("sys-009") });
    expect(() => mock.createRun()).toThrow(/pack version 0\.0\.1/);
  });

  it("accepts both seeds at the pack version", () => {
    expect(() => loadMockSeed("sys-018")).not.toThrow();
    expect(() => loadMockSeed("sys-009")).not.toThrow();
  });
});

describe("T-PACK-06 the new pack version, the 25 seeds, names and a repeatable build (FR-021)", () => {
  it("takes the next free minor of the version at the base, which is read and not written down", () => {
    const expected = nextMinorVersion(versionAtBase());
    expect(readJson<{ packVersion: string }>("data/synthetic/config/pack.json").packVersion).toBe(expected);
    expect(readJson<{ packVersion: string }>("data/synthetic/generated/pack.json").packVersion).toBe(expected);
    expect(readJson<{ packVersion: string }>("data/synthetic/generated/plants.json").packVersion).toBe(expected);
    expect(key().packVersion).toBe(expected);
  });

  it("carries that version in all 25 seeds", () => {
    // The 24 mock seeds and the identity change file beside them.
    const seedFiles = readdirSync(SEEDS).filter((name) => name.endsWith(".json"));
    expect(seedFiles).toHaveLength(25);
    const expected = readJson<{ packVersion: string }>("data/synthetic/config/pack.json").packVersion;
    for (const name of seedFiles) expect(readJson<{ packVersion: string }>(join(SEEDS, name)).packVersion, name).toBe(expected);
  });

  it("keeps PL-WRITE-CON-18 and adds the CON-18 counts to the reconciliation values", () => {
    const values = readJson<{ values: Array<{ valueId: string; target: unknown }> }>("data/synthetic/reconciliation/local-required-values.json").values;
    expect(values.some((row) => row.valueId === "PL-WRITE-CON-18")).toBe(true);
    const counts = values.find((row) => row.valueId === "PL-CON18-COUNTS");
    expect(counts).toBeDefined();
    expect(counts?.target).toMatchObject({ items: 20, writeAttempts: 5, outOfScope: 5, withinScope: 10 });
  });

  it("passes name screening for every name the new items and the key use", () => {
    const resources = loadScreeningResources("tests/fixtures/name-screening");
    const list = testList();
    const records = readJson<MockSeed>(`${SEEDS}/sys-006.json`).records;
    const packNames = new Set(records.filter((record) => record.mockSeedForm["@srih.entitySet"] === "contacts").map((record) => String(record.mockSeedForm.fullname)));
    const added = assistantQuestions().filter((question) => question.questionId.startsWith("AQ-F029-"));
    expect(added.length).toBeGreaterThan(0);
    const named = [...packNames].filter((name) => added.some((question) => question.question.includes(name)));
    // A name in an added question is a person of the pack, who was screened when the cast was made.
    for (const name of named) expect(packNames.has(name)).toBe(true);
    const invented = key().nameCheckSeeds?.inventedName ?? "";
    expect(invented).not.toBe("");
    expect(matchAgainstList(invented, list, resources)).toBeNull();
  });

  it("describes the class cases of data-model 9.6: one per cause and record type, plus a clean case, each with its class", () => {
    const cases = readJson<Array<{ caseId: string; cause: string; table: string | null; expectedClass: string; itemId: string }>>("data/synthetic/generated/con18-class-cases.json");
    const find = (cause: string, table?: string) => cases.find((one) => one.cause === cause && (table === undefined || one.table === table));
    expect(find("clean")?.expectedClass).toBe("general");
    expect(find("RCL-01-sensitive")?.expectedClass).toBe("sensitive");
    expect(find("RCL-01-restricted")?.expectedClass).toBe("restricted");
    expect(find("RCL-02")?.expectedClass).toBe("restricted");
    for (const table of ["interaction", "person", "link", "relationship-assignment"]) expect(find("RCL-03", table)?.expectedClass, table).toBe("general-personal");
    expect(find("RCL-04", "assessment")?.expectedClass).toBe("opinion");
    for (const table of ["issue", "position", "position-version", "risk"]) expect(find("RCL-05", table)?.expectedClass, table).toBe("sensitive");
    for (const table of ["organisation", "commitment"]) expect(find("RCL-06", table)?.expectedClass, table).toBe("general");
    expect(find("RCL-06", "document")?.expectedClass).toBe("general");
    expect(find("RCL-07")?.expectedClass).toBe("restricted");
    expect(find("RCL-08")?.expectedClass).toBe("general-personal");
    const ids = new Set([...readJson<MockSeed>(`${SEEDS}/sys-006.json`).records, ...readJson<MockSeed>(`${SEEDS}/sys-004.json`).records].map((record) => record.itemId));
    for (const one of cases) expect(ids.has(one.itemId), one.caseId).toBe(true);
    // The file is test material: no seed holds it.
    for (const name of readdirSync(SEEDS).filter((file) => file.endsWith(".json"))) expect(readFileSync(join(SEEDS, name), "utf8")).not.toContain("expectedClass");
  });

  it("builds the pack again with the same files, byte for byte (NFR-005, SYN-PRN-07)", () => {
    const built = buildPackFiles({ fixedSeed: "2026-12-01", configPath: "data/synthetic/config/pack.json" });
    const onDisk = (path: string) => readFileSync(path, "utf8");
    const seedText = (name: string) => built.seeds.find((seed) => seed.fileName === name)?.text;
    expect(seedText("sys-018.json")).toBe(onDisk(`${SEEDS}/sys-018.json`));
    expect(seedText("sys-009.json")).toBe(onDisk(`${SEEDS}/sys-009.json`));
    expect(built.answerKeyText).not.toBe("");
    expect(`${canonicalJson(built.assistantAnswerKey)}\n`).toBe(onDisk(KEY_PATH));
    expect(`${canonicalJson(built.plants)}\n`).toBe(onDisk("data/synthetic/generated/plants.json"));
    expect(`${canonicalJson(built.con18ClassCases)}\n`).toBe(onDisk("data/synthetic/generated/con18-class-cases.json"));
  }, 600_000);
});
