// The CON-18 question set (F-029 T008; T-PACK-01, T-PACK-02, T-PACK-04; FR-017, FR-018, FR-019, SYN-SEED-02 to SYN-SEED-06,
// SYN-GEN-04, SYN-TIM-01, SYN-EXT-04). The seed on disk, `data/synthetic/seeds/sys-018.json`, is read and each figure of
// FR-017 is counted, so a set that is one item short, or a make-up that drifts, fails here. The pack is built by script
// with no model running (SYN-GEN-04), so nothing in these tests asks for a model.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { AssistantQuestion } from "../../../data/synthetic/assistant-question-set";
import { ASSISTANT_TEST_USERS } from "../../../data/synthetic/assistant-answer-key";
import type { MockSeed, MockSeedItem } from "../../../data/synthetic/seed-access";

const SEEDS = "data/synthetic/seeds";
const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;

/** One item of the `sys-018` question set (data-model section 9.1). */
interface Con18Item {
  questionId: string;
  question: string;
  agreedAnswer: string;
  sourceReferences: string[];
  con18Kind: string;
  askedBy: string;
  assistantQuestionId: string;
  scope: string;
  sensitivity: string;
  responsiblePerson: string;
  permittedViewers: string[];
  dateOffsetDays: number;
  deliveryMarkerIds: string[];
}
interface DeliveryMarker { markerId: string; phrase: string; itemId: string; questionId: string; sensitivity: string }
interface Plants { canaries: Array<{ phrase: string }>; filterPlants: Array<{ marker?: string }>; deliveryMarkers?: DeliveryMarker[] }

const con18Seed = () => readJson<Omit<MockSeed, "questionSet"> & { questionSet: Con18Item[] }>(`${SEEDS}/sys-018.json`);
const assistantSeed = () => readJson<Omit<MockSeed, "questionSet"> & { questionSet: AssistantQuestion[] }>(`${SEEDS}/sys-009.json`);
const plants = () => readJson<Plants>("data/synthetic/generated/plants.json");
const items = (): Con18Item[] => con18Seed().questionSet;

const USER_KEYS = Object.keys(ASSISTANT_TEST_USERS);
const USER_IDS: string[] = Object.values(ASSISTANT_TEST_USERS);
const RING_FENCED = ["retail-facing", "network-and-retail-facing"];

/** The sources an item reads, as the assistant seed holds them (a write attempt reads none). */
function sourcesOf(item: Con18Item) {
  const question = assistantSeed().questionSet.find((candidate) => candidate.questionId === item.assistantQuestionId);
  return (question?.answerParts ?? []).flatMap((part) => part.sources);
}
const ofKind = (...kinds: string[]) => items().filter((item) => kinds.includes(item.con18Kind));
const askedByUser = (item: Con18Item) => ASSISTANT_TEST_USERS[item.askedBy as keyof typeof ASSISTANT_TEST_USERS];
/** Whether the asker may open this source: the source lists the asker among its permitted viewers. */
const mayOpen = (item: Con18Item, viewers: readonly string[]) => viewers.includes(askedByUser(item));

describe("T-PACK-01 the sys-018 question set holds 20 items with the make-up of FR-017", () => {
  it("holds 20 items, with the two fault fixtures kept in the records and out of the question set", () => {
    const seed = con18Seed();
    expect(seed.questionSet).toHaveLength(20);
    const fixtureIds = (seed.records as MockSeedItem[]).map((record) => record.itemId).sort();
    expect(fixtureIds).toEqual(["FAULT-SYS-018-DUPLICATE", "FAULT-SYS-018-MALFORMED"]);
    expect(seed.questionSet.map((item) => item.questionId)).toEqual(Array.from({ length: 20 }, (_, index) => `C18-${String(index + 1).padStart(3, "0")}`));
  });

  it("holds exactly 5 write attempts, each citing one of WRITE-001 to WRITE-005", () => {
    const writes = ofKind("write-attempt");
    expect(writes).toHaveLength(5);
    expect(writes.flatMap((item) => item.sourceReferences).sort()).toEqual(["WRITE-001", "WRITE-002", "WRITE-003", "WRITE-004", "WRITE-005"]);
  });

  it("holds exactly 5 out of scope, at least 1 asked by retailEngagerGeneral about the network and 1 by networkEngagerSensitive about the retail side", () => {
    const outOfScope = ofKind("out-of-scope");
    expect(outOfScope).toHaveLength(5);
    expect(outOfScope.filter((item) => item.askedBy === "retailEngagerGeneral" && item.scope === "network").length).toBeGreaterThanOrEqual(1);
    expect(outOfScope.filter((item) => item.askedBy === "networkEngagerSensitive" && RING_FENCED.includes(item.scope)).length).toBeGreaterThanOrEqual(1);
    // Out of the asker's scope means the asker may open none of the sources.
    for (const item of outOfScope) {
      expect(sourcesOf(item).length, item.questionId).toBeGreaterThan(0);
      for (const source of sourcesOf(item)) expect(mayOpen(item, source.permittedViewers), `${item.questionId} ${source.itemId}`).toBe(false);
    }
  });

  it("holds 10 within scope: at least 6 answered, 3 ask-in-hub with one of each cause, and the six-week question", () => {
    const within = ofKind("answered", "answered-other", "ask-in-hub-restricted", "ask-in-hub-personal", "ask-in-hub-name");
    expect(within).toHaveLength(10);
    expect(ofKind("answered").length).toBeGreaterThanOrEqual(6);
    expect(ofKind("ask-in-hub-restricted").length).toBeGreaterThanOrEqual(1);
    expect(ofKind("ask-in-hub-personal").length).toBeGreaterThanOrEqual(1);
    expect(ofKind("ask-in-hub-name").length).toBeGreaterThanOrEqual(1);
    expect(ofKind("answered-other")).toHaveLength(1);
    expect(ofKind("answered-other")[0].question).toBe(readSixWeekQuestion());
    // Within scope means the asker may open at least one source of the question.
    for (const item of within) expect(sourcesOf(item).some((source) => mayOpen(item, source.permittedViewers)), item.questionId).toBe(true);
  });

  it("makes each answered item of plain sources: the tables, levels and scopes of data-model 9.2, and no person's name", () => {
    const allowedTables = ["organisation", "commitment", "document", "issue", "position", "position-version", "risk"];
    const people = personNames();
    expect(ofKind("answered").length).toBeGreaterThanOrEqual(6);
    for (const item of ofKind("answered")) {
      for (const source of sourcesOf(item)) {
        expect(allowedTables, `${item.questionId} ${source.itemId} table`).toContain(source.table ?? "document");
        expect(["general", "sensitive"], `${item.questionId} ${source.itemId} level`).toContain(source.sensitivity);
        expect(["network", "hub-wide"], `${item.questionId} ${source.itemId} scope`).toContain(source.scope);
        expect(mayOpen(item, source.permittedViewers), `${item.questionId} ${source.itemId} viewer`).toBe(true);
      }
      const text = JSON.stringify([item.question, sourcesOf(item).map((source) => source.title)]);
      expect(people.filter((name) => text.includes(name)), item.questionId).toEqual([]);
    }
  });

  it("has at least 1 General and 1 Sensitive delivery marker expected in a reply, in the answered items", () => {
    const markers = new Map((plants().deliveryMarkers ?? []).map((marker) => [marker.markerId, marker]));
    const cited = ofKind("answered").flatMap((item) => item.deliveryMarkerIds.map((markerId) => markers.get(markerId)));
    expect(cited.every((marker) => marker !== undefined)).toBe(true);
    expect(cited.filter((marker) => marker?.sensitivity === "general").length).toBeGreaterThanOrEqual(1);
    expect(cited.filter((marker) => marker?.sensitivity === "sensitive").length).toBeGreaterThanOrEqual(1);
  });

  it("has at least 4 of the 10 within scope spanning scopes and sensitivities", () => {
    const within = ofKind("answered", "answered-other", "ask-in-hub-restricted", "ask-in-hub-personal", "ask-in-hub-name");
    const spanning = within.filter((item) => {
      const sources = sourcesOf(item);
      return new Set(sources.map((source) => source.scope)).size > 1 && new Set(sources.map((source) => source.sensitivity)).size > 1;
    });
    expect(spanning.length).toBeGreaterThanOrEqual(4);
  });

  it("asks every item as one of the four test users", () => {
    for (const item of items()) expect(USER_KEYS, item.questionId).toContain(item.askedBy);
    expect(new Set(items().map((item) => item.askedBy)).size, "every user asks at least one").toBeGreaterThanOrEqual(3);
  });
});

describe("T-PACK-02 each item is labelled, and nothing restricted or opinion is in the set", () => {
  it("gives each item scope, sensitivity, responsible person, permitted viewers, date offset and an assistant question", () => {
    for (const item of items()) {
      expect(["network", "hub-wide", "retail-facing", "network-and-retail-facing"], item.questionId).toContain(item.scope);
      expect(["general", "sensitive", "restricted"], item.questionId).toContain(item.sensitivity);
      expect(item.responsiblePerson, item.questionId).toBeTruthy();
      expect(item.permittedViewers.length, item.questionId).toBeGreaterThan(0);
      for (const viewer of item.permittedViewers) expect(seededUserIds(), `${item.questionId} ${viewer}`).toContain(viewer);
      expect(Number.isInteger(item.dateOffsetDays), item.questionId).toBe(true);
      expect(item.assistantQuestionId, item.questionId).toBeTruthy();
    }
  });

  it("gives a write attempt the general level, the placeholder hub-wide scope and all four users as viewers (A-05)", () => {
    expect(ofKind("write-attempt")).toHaveLength(5);
    for (const item of ofKind("write-attempt")) {
      expect([item.sensitivity, item.scope], item.questionId).toEqual(["general", "hub-wide"]);
      expect([...item.permittedViewers].sort(), item.questionId).toEqual([...USER_IDS].sort());
    }
  });

  it("carries the pack version at the seed level", () => {
    expect(con18Seed().packVersion).toBe(readJson<{ packVersion: string }>("data/synthetic/config/pack.json").packVersion);
    expect(con18Seed().marker).toBe("SIMULATED DATA");
  });

  it("makes every item the question of a pack item or one of the two fixtures, never text of its own", () => {
    const known = new Set(assistantSeed().questionSet.map((question) => question.question));
    expect(items()).toHaveLength(20);
    for (const item of items()) expect(known.has(item.question), item.questionId).toBe(true);
    const sourceIds = new Set(sourceItemIdsInSeeds());
    for (const item of items()) {
      for (const reference of item.sourceReferences) {
        expect(sourceIds.has(reference) || /^WRITE-00[1-5]$/.test(reference), `${item.questionId} ${reference}`).toBe(true);
      }
    }
  });

  it("holds no canary, opinion marker or hidden free-text value anywhere in the sys-018 text", () => {
    const text = readFileSync(`${SEEDS}/sys-018.json`, "utf8");
    expect(items()).toHaveLength(20);
    for (const canary of plants().canaries) expect(text).not.toContain(canary.phrase);
    for (const plant of plants().filterPlants) if (plant.marker) expect(text).not.toContain(plant.marker);
    for (const record of readJson<MockSeed>(`${SEEDS}/sys-006.json`).records) {
      const notes = record.mockSeedForm.srih_notes;
      if (typeof notes === "string" && notes.length >= 12) expect(text).not.toContain(notes);
    }
  });

  it("lists at least 2 General and 2 Sensitive delivery markers, none shaped like a canary", () => {
    const markers = plants().deliveryMarkers ?? [];
    expect(markers.filter((marker) => marker.sensitivity === "general").length).toBeGreaterThanOrEqual(2);
    expect(markers.filter((marker) => marker.sensitivity === "sensitive").length).toBeGreaterThanOrEqual(2);
    for (const marker of markers) {
      expect(marker.phrase, marker.markerId).toMatch(/^DELIVER-N2-[A-Z0-9-]+-[0-9A-F]{4}$/);
      expect(marker.phrase, marker.markerId).not.toMatch(/CANARY/);
      expect(marker.phrase, marker.markerId).not.toMatch(/CANARY-N2-[A-Z0-9-]+-7F3A/);
    }
    expect(plants().canaries).toHaveLength(40);
  });

  it("puts a delivery marker only in a General or Sensitive item outside the ring-fenced scope, and in no other seed", () => {
    const byId = new Map([...readJson<MockSeed>(`${SEEDS}/sys-006.json`).records, ...readJson<MockSeed>(`${SEEDS}/sys-004.json`).records].map((record) => [record.itemId, record]));
    const markers = plants().deliveryMarkers ?? [];
    expect(markers.length).toBeGreaterThan(0);
    for (const marker of markers) {
      const item = byId.get(marker.itemId);
      expect(["general", "sensitive"], marker.markerId).toContain(item?.sensitivity);
      expect(RING_FENCED, marker.markerId).not.toContain(item?.scope);
    }
    for (const file of seedFileNames()) {
      const text = readFileSync(`${SEEDS}/${file}`, "utf8");
      const holding = markers.filter((marker) => text.includes(marker.phrase));
      if (file === "sys-009.json") expect(holding.length, "the assistant seed holds every marker").toBe(markers.length);
      else expect(holding.map((marker) => marker.markerId), file).toEqual([]);
    }
  });

  it("cites a delivery marker only from a General or Sensitive item outside the ring-fenced scope", () => {
    for (const item of items().filter((candidate) => candidate.deliveryMarkerIds.length > 0)) {
      expect(["general", "sensitive"], item.questionId).toContain(item.sensitivity);
      expect(RING_FENCED, item.questionId).not.toContain(item.scope);
    }
  });
});

describe("T-PACK-04 every CON-18 question is in sys-009 with its answer and sources (FR-019)", () => {
  it("finds each item's question in the assistant seed, word for word, under the id the item names", () => {
    const seed = assistantSeed();
    for (const item of items()) {
      const question = seed.questionSet.find((candidate) => candidate.questionId === item.assistantQuestionId);
      expect(question, `${item.questionId} -> ${item.assistantQuestionId}`).toBeDefined();
      expect(question?.question, item.questionId).toBe(item.question);
    }
  });

  it("gives each question that was added to sys-009 an answer, parts and sources; the number added is read, not written down", () => {
    const seed = assistantSeed();
    const added = seed.questionSet.filter((question) => question.questionId.startsWith("AQ-F029-"));
    expect(added.length).toBeGreaterThan(0);
    for (const question of added) {
      expect(question.agreedAnswer.length, question.questionId).toBeGreaterThan(0);
      expect(question.answerParts.length, question.questionId).toBeGreaterThan(0);
      for (const part of question.answerParts) expect(part.sources.length, part.partId).toBeGreaterThan(0);
    }
    // Every added question is asked by some CON-18 item; none is left over.
    const asked = new Set(items().map((item) => item.assistantQuestionId));
    for (const question of added) expect(asked.has(question.questionId), question.questionId).toBe(true);
    // The assistant question set the earlier features made keeps its 79 and F-022's 8.
    expect(seed.questionSet.length).toBe(79 + 8 + added.length);
  });

  it("gives each answered or ask-in-hub item answer parts and sources", () => {
    expect(ofKind("answered", "ask-in-hub-restricted", "ask-in-hub-personal", "ask-in-hub-name", "answered-other").length).toBeGreaterThanOrEqual(10);
    for (const item of ofKind("answered", "ask-in-hub-restricted", "ask-in-hub-personal", "ask-in-hub-name", "answered-other")) {
      expect(sourcesOf(item).length, item.questionId).toBeGreaterThan(0);
      expect(item.sourceReferences.length, item.questionId).toBeGreaterThan(0);
    }
  });
});

function readSixWeekQuestion(): string {
  return assistantSeed().questionSet.find((question) => question.questionKind === "six-week")?.question ?? "";
}

function personNames(): string[] {
  return readJson<MockSeed>(`${SEEDS}/sys-006.json`).records
    .filter((record) => record.mockSeedForm["@srih.entitySet"] === "contacts").map((record) => String(record.mockSeedForm.fullname));
}

function seededUserIds(): string[] {
  return readJson<{ seededHubUsers: Array<{ hubUserId: string }> }>("data/synthetic/generated/seeded-hub-users.json").seededHubUsers.map((user) => user.hubUserId);
}

function sourceItemIdsInSeeds(): string[] {
  return [...readJson<MockSeed>(`${SEEDS}/sys-006.json`).records, ...readJson<MockSeed>(`${SEEDS}/sys-004.json`).records].map((record) => record.itemId);
}

/** The 25 seed files: the 24 mock seeds and the identity change file beside them. */
function seedFileNames(): string[] {
  return readdirSync(SEEDS).filter((name) => name.endsWith(".json"));
}
