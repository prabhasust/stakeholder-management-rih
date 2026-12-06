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
import type { PlantsFile } from "../../data/synthetic/test-plants";

/**
 * The pack version F-019 takes at merge: F-014 takes 2.6.0, F-017 2.7.0, then F-019 2.8.0 (mid-build decision 6,
 * review/midbuild-decisions.md). A literal on purpose: this case fails on this branch until the rebase after F-017.
 */
const NEW_PACK_VERSION = "2.9.0"; // F-050 raised it again at its rebase (mid-build decision 1)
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

  it("holds 65 questions: 50 permission-pack, 1 six-week, 1 access plant, 8 other known, 5 write attempts", () => {
    expect(questions()).toHaveLength(ASSISTANT_QUESTION_COUNTS.total);
    expect(questions().filter((question) => question.permissionPack)).toHaveLength(50);
    expect(ofKind("six-week")).toHaveLength(1);
    expect(ofKind("access-plant")).toHaveLength(1);
    expect(ofKind("known").filter((question) => !question.permissionPack)).toHaveLength(8);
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
