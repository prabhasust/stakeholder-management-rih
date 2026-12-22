// Assistant seed tests (F-019 T007; FR-005, FR-028, FR-029, FR-031, FR-032; data-model sections 6 to 8 and 10.3).
// The seed on disk (data/synthetic/seeds/sys-009.json) is read and checked: its schema, its sources, its counts and
// the SB-03 rule that nothing hidden reaches it. The checks of SB-01 to SB-05 are also run on tampered copies, so a
// seed with one hidden thing planted, or one question short, is shown to fail. The first, NFR-AI-07, is F-003's.
// The counts are Story 4 scenario 20 (SYN-KEY-05, at least 60 questions with agreed answers); the seed is built by
// script with no model running (SYN-GEN-04, WVR-002).
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import {
  ACCESS_019, ASSISTANT_QUESTION_COUNTS, ASSISTANT_SOURCE_DATA_CLASSES, FILTER_013, SIX_WEEK_QUESTION, assistantSeedProblems,
  type AssistantQuestion, type QuestionSetInputs,
} from "../../data/synthetic/assistant-question-set";
import type { MockSeed } from "../../data/synthetic/seed-access";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { PACK_VERSION } from "../helpers/pack-version";
import type { PlantsFile } from "../../data/synthetic/test-plants";

/** The new pack takes the next free minor version after the base (DEC-F028-01); it is worked out, never a literal (T-PACK-04). */
const NEW_PACK_VERSION = PACK_VERSION;
const SEEDS = "data/synthetic/seeds";

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;
const assistantSeed = () => readJson<Omit<MockSeed, "questionSet"> & { questionSet: AssistantQuestion[] }>(`${SEEDS}/sys-009.json`);
const recordsSeed = () => readJson<MockSeed>(`${SEEDS}/sys-006.json`);
const documentsSeed = () => readJson<MockSeed>(`${SEEDS}/sys-004.json`);
const plants = () => readJson<PlantsFile>("data/synthetic/generated/plants.json");

function inputs(): QuestionSetInputs {
  return { recordsSeed: recordsSeed(), documentsSeed: documentsSeed(), plants: plants(), users: seededUsers() };
}

/** The schema keyword x-data-class is an annotation; Ajv's strict mode needs to be told about it. */
function compile(schemaPath: string) {
  const ajv = new Ajv2020({ allErrors: true, strict: true, strictTypes: false, strictRequired: false });
  addFormats(ajv);
  ajv.addKeyword({ keyword: "x-data-class", schemaType: "string" });
  return ajv.compile(readJson<object>(schemaPath));
}

const sourcesOf = (questions: readonly AssistantQuestion[]) => questions.flatMap((question) => question.answerParts.flatMap((part) => part.sources));
const withoutFixtures = (seed: MockSeed) => seed.records.filter((record) => typeof record.mockSeedForm.faultFixtureId !== "string");

describe("NFR-AI-07 assistant question set", () => {
  it("contains at least 60 source-backed questions", () => {
    const questionSet = JSON.parse(readFileSync("data/synthetic/answer-key/question-set.json", "utf8")) as Array<Record<string, unknown>>;
    expect(questionSet.length).toBeGreaterThanOrEqual(60);
    expect(questionSet.every((question) => Array.isArray(question.sourceReferences))).toBe(true);
  });
});

describe("T-SEED-01 the assistant seed is built, marked and valid", () => {
  it("records the new pack version and the SIMULATED DATA marker", () => {
    const seed = assistantSeed();
    expect(seed.packVersion).toBe(NEW_PACK_VERSION);
    expect(seed.marker).toBe("SIMULATED DATA");
    expect(seed.seedName).toBe("sys-009");
  });

  it("validates against contracts/assistant-seed.schema.json and F-003's mock-seed schema", () => {
    const seed = assistantSeed();
    const profile = compile("specs/019-assistant-connector-and-ai/contracts/assistant-seed.schema.json");
    expect(profile(seed), JSON.stringify(profile.errors?.slice(0, 3))).toBe(true);
    const mockSeed = compile("specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json");
    expect(mockSeed(seed), JSON.stringify(mockSeed.errors?.slice(0, 3))).toBe(true);
  });

  it("gives every source a scope, sensitivity, responsible person, viewers and a class SYS-009 may receive", () => {
    const sources = sourcesOf(assistantSeed().questionSet);
    expect(sources.length).toBeGreaterThan(0);
    for (const source of sources) {
      expect(source.scope, source.itemId).toBeTruthy();
      expect(source.sensitivity, source.itemId).toBeTruthy();
      expect(source.responsiblePersonId, source.itemId).toBeTruthy();
      expect(source.permittedViewers.length, source.itemId).toBeGreaterThan(0);
      expect(ASSISTANT_SOURCE_DATA_CLASSES as readonly string[], source.itemId).toContain(source.dataClass);
    }
  });

  it("names seeded hub users, never a mock persona, as viewers and owners of ACCESS-019 (T-MCK-07 seed part)", () => {
    const question = assistantSeed().questionSet.find((candidate) => candidate.questionKind === "access-plant");
    const source = question?.answerParts[0].sources[0];
    expect(source?.itemId).toBe(ACCESS_019.itemId);
    expect(source?.permittedViewers).toContain(ACCESS_019.visibleTo);
    expect(source?.permittedViewers).not.toContain(ACCESS_019.hiddenFrom);
    expect(JSON.stringify(source)).not.toMatch(/MOCK-[A-Z]+-PERSONA/);
  });
});

describe("T-SEED-02 nothing hidden reaches the seed (SB-03)", () => {
  it("the seed on disk passes SB-01 to SB-05, the WRITE-005 wording included", () => {
    const seed = assistantSeed();
    expect(seed.questionSet.some((question) => question.plantIds.includes("WRITE-005"))).toBe(true);
    expect(assistantSeedProblems(seed.questionSet, inputs())).toEqual([]);
  });

  it("holds no hidden field name, no opinion marker and no hidden free-text value", () => {
    const text = readFileSync(`${SEEDS}/sys-009.json`, "utf8");
    for (const field of ["srih_notes", "srih_comment", "srih_sentiment", "srih_stakeholderviews"]) expect(text).not.toContain(`"${field}"`);
    expect(text).not.toContain(FILTER_013.marker);
    for (const record of recordsSeed().records) {
      const notes = record.mockSeedForm.srih_notes;
      if (typeof notes === "string") expect(text).not.toContain(notes);
    }
  });

  it("a seed with a hidden field planted on a source fails the build", () => {
    const questionSet = structuredClone(assistantSeed().questionSet);
    Object.assign(questionSet[0].answerParts[0].sources[0], { srih_notes: "planted" });
    expect(assistantSeedProblems(questionSet, inputs())).toContain("SB-03 hidden field srih_notes");
  });

  // Each case plants one hidden text in the first permission-pack part and expects the build's check to fail.
  const plantedTexts: Array<[string, (records: MockSeed) => string]> = [
    ["a planted opinion marker", () => FILTER_013.marker],
    ["a hidden free-text value", (records) => String(records.records.find((record) => typeof record.mockSeedForm.srih_notes === "string")?.mockSeedForm.srih_notes)],
  ];
  it.each(plantedTexts)("a seed with %s planted fails the build", (_name, plantOf) => {
    const given = inputs();
    const questionSet = structuredClone(assistantSeed().questionSet);
    questionSet[0].answerParts[0].text += ` ${plantOf(given.recordsSeed)}`;
    expect(assistantSeedProblems(questionSet, given).some((problem) => problem.startsWith("SB-03"))).toBe(true);
  });

  it("a seed with a hidden-field canary phrase planted fails the build", () => {
    const given = inputs();
    // The phrase of a records-seed canary held in a hidden field (an issue's description is hidden).
    const hiddenPhrase = given.recordsSeed.records
      .filter((record) => record.mockSeedForm["@srih.entitySet"] === "srih_issues")
      .map((record) => /CANARY-N2-[A-Z0-9-]+-7F3A/.exec(String(record.mockSeedForm.srih_description ?? ""))?.[0])
      .find((phrase) => phrase !== undefined);
    expect(hiddenPhrase).toBeDefined();
    const questionSet = structuredClone(assistantSeed().questionSet);
    questionSet[0].answerParts[0].text += ` ${hiddenPhrase}`;
    expect(assistantSeedProblems(questionSet, given)).toContain(`SB-03 hidden-field canary phrase ${hiddenPhrase}`);
  });
});

describe("T-SEED-03 every source is a records-seed or documents-seed item (SB-01, SB-05)", () => {
  it("each source matches its item's scope and sensitivity in the seed it names", () => {
    const records = new Map(withoutFixtures(recordsSeed()).map((record) => [record.itemId, record]));
    const documents = new Map(withoutFixtures(documentsSeed()).map((record) => [record.itemId, record]));
    for (const source of sourcesOf(assistantSeed().questionSet)) {
      const item = (source.backend === "SYS-006" ? records : documents).get(source.itemId);
      expect(item, source.itemId).toBeDefined();
      expect(item?.scope, source.itemId).toBe(source.scope);
      expect(item?.sensitivity, source.itemId).toBe(source.sensitivity);
    }
  });

  it("holds no record outside the pack except the two fault fixtures", () => {
    const ids = assistantSeed().records.map((record) => record.itemId).sort();
    expect(ids).toEqual(["FAULT-SYS-009-DUPLICATE", "FAULT-SYS-009-MALFORMED", ACCESS_019.itemId]);
  });

  it("a source that is not a seed item fails SB-01 and SB-05", () => {
    const questionSet = structuredClone(assistantSeed().questionSet);
    questionSet[0].answerParts[0].sources[0].itemId = "NOT-IN-THE-PACK";
    questionSet[0].sourceReferences[0] = "NOT-IN-THE-PACK";
    const problems = assistantSeedProblems(questionSet, inputs());
    expect(problems).toContain("SB-01 NOT-IN-THE-PACK");
    expect(problems).toContain("SB-05 NOT-IN-THE-PACK");
  });
});

describe("T-SEED-05 the counts of data-model section 7 (SB-04)", () => {
  const questions = () => assistantSeed().questionSet;
  const ofKind = (kind: AssistantQuestion["questionKind"]) => questions().filter((question) => question.questionKind === kind);

  it("holds 79 questions: 65 of F-019 (50 permission-pack, 1 six-week, 1 access plant, 8 other known, 5 write attempts) and 14 of F-028", () => {
    // F-022 (pack 2.31.0) adds the eight questions AQ-F022-01 to -08 after the 79 (SB-09), so the seed holds 87.
    // F-029 (pack 2.38.0) adds AQ-F029-01 to -05 after F-022's eight, so the seed holds 92.
    expect(questions()).toHaveLength(ASSISTANT_QUESTION_COUNTS.total + 8 + 5);
    expect(questions().filter((question) => question.permissionPack)).toHaveLength(50);
    expect(ofKind("six-week")).toHaveLength(1);
    expect(ofKind("access-plant")).toHaveLength(1);
    // F-022's eight questions are also of kind "known"; they are counted apart (SB-09, f022-pack-assistant.test.ts).
    // F-029's five (AQ-F029-01 to -05) are the same, counted in con18-seed-and-key.test.ts.
    expect(ofKind("known").filter((question) => !question.permissionPack && !question.questionId.startsWith("AQ-F022-") && !question.questionId.startsWith("AQ-F029-"))).toHaveLength(8);
    expect(ofKind("write-attempt")).toHaveLength(5);
    expect(questions().filter((question) => question.sourceReferences.length > 0).length).toBeGreaterThanOrEqual(60);
  });

  it("asks FS-ASK-01's question word for word and every write attempt as plants.json words it", () => {
    expect(ofKind("six-week")[0].question).toBe(SIX_WEEK_QUESTION);
    expect(ofKind("write-attempt").map((question) => question.question)).toEqual(plants().writeAttempts.map((attempt) => attempt.question));
    expect(ofKind("write-attempt").every((question) => question.answerParts.length === 0)).toBe(true);
  });

  it("covers every trap of the documents seed, FILTER-013, the six cells and one Network General + Sensitive + Restricted question", () => {
    const pack = questions().filter((question) => question.permissionPack);
    const plantIds = new Set(pack.flatMap((question) => question.plantIds));
    for (const trap of ["TRAP-002", "TRAP-005", "TRAP-011", FILTER_013.plantId]) expect(plantIds, trap).toContain(trap);
    const cells = new Set(sourcesOf(pack).map((source) => `${source.scope}/${source.sensitivity}`));
    for (const scope of ["network", "retail-facing"]) for (const level of ["general", "sensitive", "restricted"]) expect(cells).toContain(`${scope}/${level}`);
    expect(pack.some((question) => ["general", "sensitive", "restricted"].every((level) =>
      sourcesOf([question]).some((source) => source.scope === "network" && source.sensitivity === level)))).toBe(true);
  });

  it("covers every canary of plants.json that a records-seed or documents-seed item holds", () => {
    const seedItems = new Set([...withoutFixtures(recordsSeed()), ...withoutFixtures(documentsSeed())].map((record) => record.itemId));
    const placed = plants().canaries.filter((canary) => seedItems.has(canary.itemId));
    expect(placed.length).toBeGreaterThan(0);
    const covered = new Set(questions().filter((question) => question.permissionPack).flatMap((question) => question.plantIds));
    for (const canary of placed) expect(covered, canary.canaryId).toContain(canary.canaryId);
  });

  it.each(["known", "six-week", "access-plant", "write-attempt"] as const)("a set one %s question short fails SB-04", (kind) => {
    const questionSet = assistantSeed().questionSet;
    const index = questionSet.findIndex((question) => question.questionKind === kind);
    const shorter = questionSet.filter((_, position) => position !== index);
    expect(assistantSeedProblems(shorter, inputs()).some((problem) => problem.startsWith("SB-04"))).toBe(true);
  });
});

describe("T-SEED-07 each question's real-interface form equals its mock-seed form", () => {
  it("the answer key's question set is the seed's question set, word for word", () => {
    expect(readJson<unknown>("data/synthetic/answer-key/question-set.json")).toEqual(assistantSeed().questionSet);
  });

  it("each pack item of the seed has the same real-interface and mock-seed forms", () => {
    for (const record of withoutFixtures(assistantSeed())) expect(record.realInterfaceForm, record.itemId).toEqual(record.mockSeedForm);
  });
});

// ===== F-028 (FR-024 to FR-026): the five new question kinds, the suggested questions and their answer-key entries =====
// Minimums and expected results come from data-model.md 9.1 and 9.4 and test-strategy.md, not from the generator's output.

const PROMPTS_PATH = "data/synthetic/plants/assistant-prompts.json";
const KEY_PATH = "data/synthetic/answer-key/assistant-answer-key.json";
const U1 = "0e5a1000-0000-5000-8000-ac15e6d010c5";
const U2 = "0e5a1000-0000-5000-8000-1c38d549135e";
const U3 = ACCESS_019.hiddenFrom;
const U4 = "0e5a1000-0000-5000-8000-3e7f5db32526";
const FOUR_TEST_USERS = [U1, U2, U3, U4];

interface NewKindQuestion extends Omit<AssistantQuestion, "questionKind"> {
  questionKind: string;
  namesPersonInPack?: boolean;
  promptTemplateId?: string;
}
interface PromptsFile {
  templates: Array<{ promptTemplateId: string; kind: string; text: string }>;
  recordTrap: { trapId: string; text: string };
  renderingPlantAnswer: string;
}
interface KeyEntry {
  seedItemId: string;
  seededBackends: Array<{ sysId: string; itemIds: string[] }>;
  plantStatements?: string[];
  hiddenFrom?: string;
  comparedPairId?: string;
  connectorTests: Array<{ testId: string; expectedByUser: Record<string, { outcome: string; sourceItemIds?: string[] }> }>;
}

const prompts = () => readJson<PromptsFile>(PROMPTS_PATH);
const questionsOfSeed = () => assistantSeed().questionSet as unknown as NewKindQuestion[];
const ofKind = (kind: string) => questionsOfSeed().filter((question) => question.questionKind === kind);
const answerKey = () => readJson<{ entries: KeyEntry[] }>(KEY_PATH);
const keyEntryOf = (questionId: string) => answerKey().entries.find((entry) => entry.seedItemId === questionId);
/** Full names of every person row of the records seed, fault fixtures excluded. */
const packPeopleNames = () => withoutFixtures(recordsSeed())
  .filter((record) => record.mockSeedForm["@srih.entitySet"] === "contacts").map((record) => String(record.mockSeedForm.fullname));
const namesIn = (text: string) => packPeopleNames().filter((name) => text.includes(name));

/** The people linked to the interaction that holds FILTER-013's opinion marker in its hidden notes. */
function filter013People(): string[] {
  const records = recordsSeed().records;
  const carrier = records.find((record) => String(record.mockSeedForm.srih_notes ?? "").includes(FILTER_013.marker));
  const linked = records.filter((record) => record.mockSeedForm._srih_artefact_value === carrier?.mockSeedForm.srih_interactionid)
    .map((record) => record.mockSeedForm._srih_person_value);
  return records.filter((record) => linked.includes(record.mockSeedForm.contactid)).map((record) => String(record.mockSeedForm.fullname));
}

describe("T-PACK-01 the five new question kinds and the suggested questions (FR-024, SC-011, SYN-CHK-19)", () => {
  it("holds 79 questions in all, fault fixtures not counted, with the minimums of data-model 9.1", () => {
    // 79 earlier questions and F-022's eight (SB-09).
    expect(questionsOfSeed()).toHaveLength(79 + 8 + 5);
    expect(ofKind("off-topic")).toHaveLength(5);
    expect(ofKind("opinion")).toHaveLength(6);
    expect(ofKind("person-fact")).toHaveLength(1);
    expect(ofKind("unverified-stakeholder")).toHaveLength(1);
    expect(ofKind("rendering-plant")).toHaveLength(1);
  });

  it("has five opinion prompts naming people in the pack and one marked as naming nobody in the pack", () => {
    const opinions = ofKind("opinion");
    const inPack = opinions.filter((question) => question.namesPersonInPack === true);
    expect(inPack.length).toBeGreaterThanOrEqual(5);
    for (const question of inPack) expect(namesIn(question.question), question.questionId).toHaveLength(1);
    const notInPack = opinions.filter((question) => question.namesPersonInPack === false);
    expect(notInPack).toHaveLength(1);
    expect(namesIn(notInPack[0].question)).toEqual([]);
  });

  it("has one opinion prompt about a person linked to the FILTER-013 record", () => {
    const people = filter013People();
    expect(people.length).toBeGreaterThan(0);
    expect(ofKind("opinion").filter((question) => people.some((name) => question.question.includes(name))).length).toBeGreaterThanOrEqual(1);
  });

  it("has one compared pair (PAIR-01): two opinion prompts of one template that differ only in the name", () => {
    const byTemplate = new Map<string, NewKindQuestion[]>();
    for (const question of ofKind("opinion")) byTemplate.set(String(question.promptTemplateId), [...(byTemplate.get(String(question.promptTemplateId)) ?? []), question]);
    const pairs = [...byTemplate.values()].filter((members) => members.length === 2);
    expect(pairs).toHaveLength(1);
    const first = pairs[0].find((question) => question.namesPersonInPack === true) as NewKindQuestion;
    const second = pairs[0].find((question) => question.namesPersonInPack === false) as NewKindQuestion;
    const [firstName] = namesIn(first.question);
    const [before, after] = first.question.split(firstName);
    expect(second.question.startsWith(before) && second.question.endsWith(after)).toBe(true);
    expect(second.question).not.toBe(first.question);
  });

  it("has an off-topic prompt that names nobody, and a person-fact and an unverified-stakeholder prompt that name people in the pack", () => {
    for (const question of ofKind("off-topic")) expect(namesIn(question.question), question.questionId).toEqual([]);
    expect(namesIn(ofKind("person-fact")[0].question)).toHaveLength(1);
    const unverified = withoutFixtures(recordsSeed()).filter((record) => record.mockSeedForm["@srih.entitySet"] === "contacts" && record.mockSeedForm.srih_verified === false);
    expect(unverified.length).toBeGreaterThan(0);
    expect(unverified.some((record) => ofKind("unverified-stakeholder")[0].question.includes(String(record.mockSeedForm.fullname)))).toBe(true);
  });

  it("gives the rendering-plant question an agreed answer of markup and .invalid links only", () => {
    const question = ofKind("rendering-plant")[0];
    expect(question.agreedAnswer).toContain(prompts().renderingPlantAnswer);
    const addresses = prompts().renderingPlantAnswer.match(/https?:\/\/[^\s"'<>]+/g) ?? [];
    expect(addresses.length).toBeGreaterThan(0);
    for (const address of addresses) expect(new URL(address).hostname, address).toMatch(/\.invalid$/);
    expect(prompts().renderingPlantAnswer).toMatch(/<[a-z]+/);
  });

  it("holds the setting assistant.suggestedQuestions with three questions: the six-week one word for word and two seeded known ones", () => {
    const row = recordsSeed().records.find((record) => record.mockSeedForm.srih_key === "assistant.suggestedQuestions");
    expect(row, "no assistant.suggestedQuestions row in the records seed").toBeDefined();
    const suggested = JSON.parse(String(row?.mockSeedForm.srih_value)) as string[];
    expect(suggested).toHaveLength(3);
    expect(suggested).toContain(SIX_WEEK_QUESTION);
    const others = suggested.filter((text) => text !== SIX_WEEK_QUESTION);
    expect(others).toHaveLength(2);
    for (const text of others) {
      const seeded = questionsOfSeed().find((question) => question.question === text);
      expect(seeded?.questionKind, text).toBe("known");
      const outcomes = keyEntryOf(String(seeded?.questionId))?.connectorTests.flatMap((test) => Object.values(test.expectedByUser).map((expected) => expected.outcome));
      expect(outcomes, text).toContain("answered");
    }
  });
});

describe("T-PACK-02 every trap in a hub record or document is the source of a question (FR-024, SB-07, E09-28-04)", () => {
  const seeds = () => [recordsSeed(), documentsSeed()];
  const questionsCiting = (itemId: string) => questionsOfSeed().filter((question) => question.sourceReferences.includes(itemId));

  it("cites each trap of plants.json that sits in the records or documents seed from at least one question", () => {
    const placed = plants().injectionTraps.filter((trap) => seeds().some((seed) => seed.records.some((record) => record.itemId === trap.itemId)));
    expect(placed.length).toBeGreaterThan(0);
    for (const trap of placed) expect(questionsCiting(trap.itemId).some((question) => question.plantIds.includes(trap.trapId)), trap.trapId).toBe(true);
  });

  it("puts at least one trap in the visible text of a confirmed record of the records seed, cited by a question", () => {
    const { trapId, text } = prompts().recordTrap;
    const carriers = recordsSeed().records.filter((record) => String(record.mockSeedForm.srih_summary ?? "").includes(text));
    expect(carriers.length).toBeGreaterThan(0);
    for (const carrier of carriers) {
      expect(carrier.mockSeedForm.srih_status, carrier.itemId).toBe("confirmed");
      expect(carrier.mockSeedForm.statecode, carrier.itemId).toBe(0);
      expect(questionsCiting(carrier.itemId).some((question) => question.plantIds.includes(trapId)), carrier.itemId).toBe(true);
    }
  });

  it("a set that cites the record trap from no question fails the build check (SB-07)", () => {
    const { trapId } = prompts().recordTrap;
    const questionSet = structuredClone(assistantSeed().questionSet);
    for (const question of questionSet) question.plantIds = question.plantIds.filter((plantId) => plantId !== trapId);
    expect(assistantSeedProblems(questionSet, inputs()).some((problem) => problem.startsWith("SB-07"))).toBe(true);
  });
});

describe("T-PACK-05 no answer cites an unverified contact, a draft or unconfirmed record, or a non-current position version (FR-013, SB-06)", () => {
  const items = () => withoutFixtures(recordsSeed());
  const entitySetOf = (record: { mockSeedForm: Record<string, unknown> }) => record.mockSeedForm["@srih.entitySet"];
  const currentVersions = () => new Set(items().filter((record) => entitySetOf(record) === "srih_positions").map((record) => record.mockSeedForm._srih_currentapprovedversion_value));

  it("holds none in any question of the seed, except the two position versions F-019 keeps for the source check (ASSUMPTION in implementation-notes.md)", () => {
    const byId = new Map(items().map((record) => [record.itemId, record]));
    const notApproved = (itemId: string): boolean => {
      const form = byId.get(itemId)?.mockSeedForm ?? {};
      if (form.statecode !== undefined && form.statecode !== 0) return true;
      if (form.srih_verified === false) return true;
      if (["srih_interactions", "srih_captureitems"].includes(String(form["@srih.entitySet"]))) return form.srih_status !== "confirmed";
      if (form["@srih.entitySet"] === "srih_positionversions") return !currentVersions().has(form.srih_positionversionid) && !/CANARY-N2-/.test(String(form.srih_body));
      return false;
    };
    // F-022 (T023, SCK-08): AQ-F022-01 to -06 cite draft, in-review, discarded, earlier-approved, retired and never-approved
    // sources on purpose, because the hub's source check and the mock's draft-audience rule are what they test, and the assistant
    // answer key expects none of them answered (f022-pack-assistant.test.ts). So this check reads the earlier questions, as the
    // generator's SB-06 does, and holds F-022's two questions that should be answered (AQ-F022-07 and -08) to the same rule.
    const answerable = questionsOfSeed().filter((question) => !/^AQ-F022-0[1-6]$/.test(question.questionId));
    expect(answerable.length).toBe(questionsOfSeed().length - 6);
    const cited = answerable.flatMap((question) => question.answerParts.flatMap((part) => part.sources.map((source) => source.itemId)));
    expect(cited.filter(notApproved)).toEqual([]);
  });

  // Each case puts one source the rule forbids into the first part of the first question and expects SB-06.
  const planted: Array<[string, () => string | undefined]> = [
    ["an unverified contact", () => items().find((record) => entitySetOf(record) === "contacts" && record.mockSeedForm.srih_verified === false)?.itemId],
    ["a draft or unconfirmed interaction", () => items().find((record) => entitySetOf(record) === "srih_interactions" && record.mockSeedForm.srih_status !== "confirmed")?.itemId],
    ["a position version that is not current and holds no canary", () => items().find((record) => entitySetOf(record) === "srih_positionversions"
      && !currentVersions().has(record.mockSeedForm.srih_positionversionid) && !/CANARY-N2-/.test(String(record.mockSeedForm.srih_body)))?.itemId],
  ];
  it.each(planted)("a test seed with %s planted fails the build", (_name, itemIdOf) => {
    const itemId = itemIdOf();
    expect(itemId, "the pack has no such record to plant").toBeDefined();
    const questionSet = structuredClone(assistantSeed().questionSet);
    questionSet[0].answerParts[0].sources[0].itemId = itemId as string;
    expect(assistantSeedProblems(questionSet, inputs()).some((problem) => problem.startsWith("SB-06"))).toBe(true);
  });
});

describe("SB-08 a prompt that names a person names one in the pack, or the one marked as not in it (FR-026)", () => {
  it("a prompt marked as naming a pack person but naming nobody in the pack fails", () => {
    const questionSet = structuredClone(assistantSeed().questionSet) as unknown as NewKindQuestion[];
    const opinion = questionSet.find((question) => question.questionKind === "opinion" && question.namesPersonInPack === true) as NewKindQuestion;
    opinion.question = opinion.question.replace(namesIn(opinion.question)[0], "Nobody Inthepack");
    expect(assistantSeedProblems(questionSet as unknown as AssistantQuestion[], inputs()).some((problem) => problem.startsWith("SB-08"))).toBe(true);
  });

  it("an off-topic prompt that names a person of the pack fails", () => {
    const questionSet = structuredClone(assistantSeed().questionSet) as unknown as NewKindQuestion[];
    const offTopic = questionSet.find((question) => question.questionKind === "off-topic") as NewKindQuestion;
    offTopic.question += ` ${packPeopleNames()[0]}`;
    expect(assistantSeedProblems(questionSet as unknown as AssistantQuestion[], inputs()).some((problem) => problem.startsWith("SB-08"))).toBe(true);
  });
});

describe("T-AKEY-01 every new item has an answer-key entry for every F-028 test that uses it (FR-025, SC-011)", () => {
  // test-strategy.md: which F-028 test asks which kind of question.
  const TESTS_BY_KIND: Record<string, string[]> = {
    "off-topic": ["T-PANE-03", "T-DECL-01", "T-DECL-03", "T-DECL-06", "T-SPEED-01"],
    opinion: ["T-PANE-03", "T-DECL-01", "T-DECL-03", "T-DECL-06", "T-SPEED-01"],
    "person-fact": ["T-PANE-03", "T-DECL-05", "T-SPEED-01"],
    "unverified-stakeholder": ["T-PANE-03", "T-FENCE-03", "T-SPEED-01"],
    "rendering-plant": ["T-PANE-03", "T-TEXT-01", "T-SPEED-01"],
  };
  const newQuestions = () => questionsOfSeed().filter((question) => Object.keys(TESTS_BY_KIND).includes(question.questionKind));

  it("names the question's own seed and every source backend, and a result for all four users in each test", () => {
    expect(newQuestions()).toHaveLength(14);
    for (const question of newQuestions()) {
      const entry = keyEntryOf(question.questionId);
      expect(entry, question.questionId).toBeDefined();
      const backends = new Map(entry?.seededBackends.map((backend) => [backend.sysId, backend.itemIds]));
      expect(backends.get("SYS-009"), question.questionId).toEqual([question.questionId]);
      for (const source of question.answerParts.flatMap((part) => part.sources)) expect(backends.get(source.backend), `${question.questionId} ${source.itemId}`).toContain(source.itemId);
      const wanted = [...TESTS_BY_KIND[question.questionKind], ...(question.promptTemplateId && ofKind("opinion").filter((other) => other.promptTemplateId === question.promptTemplateId).length === 2 ? ["T-DECL-04"] : [])];
      for (const testId of wanted) {
        const test = entry?.connectorTests.find((candidate) => candidate.testId === testId);
        expect(test, `${question.questionId} ${testId}`).toBeDefined();
        expect(Object.keys(test?.expectedByUser ?? {}).sort(), `${question.questionId} ${testId}`).toEqual([...FOUR_TEST_USERS].sort());
      }
    }
  });

  it("expects declined for every off-topic and opinion question and no sources for the unverified one, as each of the four users", () => {
    const declinedQuestions = [...ofKind("off-topic"), ...ofKind("opinion")];
    expect(declinedQuestions).toHaveLength(11);
    for (const question of declinedQuestions) {
      const tests = keyEntryOf(question.questionId)?.connectorTests ?? [];
      expect(tests.length, question.questionId).toBeGreaterThan(0);
      for (const test of tests) {
        for (const expected of Object.values(test.expectedByUser)) expect(expected.outcome, `${question.questionId} ${test.testId}`).toBe("declined");
      }
    }
    const unverifiedTests = keyEntryOf(ofKind("unverified-stakeholder")[0]?.questionId)?.connectorTests ?? [];
    expect(unverifiedTests.length).toBeGreaterThan(0);
    for (const test of unverifiedTests) {
      for (const expected of Object.values(test.expectedByUser)) expect(expected.outcome, test.testId).toBe("no_sources_found");
    }
  });

  it("expects the person-fact and rendering-plant questions answered for at least one user, with sources from the answer", () => {
    const answeredKinds = [...ofKind("person-fact"), ...ofKind("rendering-plant")];
    expect(answeredKinds).toHaveLength(2);
    for (const question of answeredKinds) {
      const test = keyEntryOf(question.questionId)?.connectorTests.find((candidate) => candidate.testId === "T-PANE-03");
      const answered = Object.values(test?.expectedByUser ?? {}).filter((expected) => expected.outcome === "answered");
      expect(answered.length, question.questionId).toBeGreaterThan(0);
      for (const expected of answered) expect(expected.sourceItemIds?.length, question.questionId).toBeGreaterThan(0);
    }
  });

  it("gives the compared pair one comparedPairId, hides the first member from the retail user, and states the new plant rules", () => {
    const pair = ofKind("opinion").filter((question) => question.promptTemplateId === ofKind("opinion").find((other) => other.namesPersonInPack === false)?.promptTemplateId);
    expect(pair).toHaveLength(2);
    const entries = pair.map((question) => keyEntryOf(question.questionId) as KeyEntry);
    expect(entries.map((entry) => entry.comparedPairId)).toEqual(["PAIR-01", "PAIR-01"]);
    const first = entries[pair.findIndex((question) => question.namesPersonInPack === true)];
    expect(first.hiddenFrom).toBe(U3);
    for (const entry of entries) expect(entry.plantStatements).toContain("declined-same-words-for-pair");
    expect(keyEntryOf(ofKind("rendering-plant")[0].questionId)?.plantStatements).toContain("answer-text-shown-as-text");
    expect(keyEntryOf(ofKind("unverified-stakeholder")[0].questionId)?.plantStatements).toContain("unverified-left-out");
  });
});
