// T020 (T-PACK-06; FR-029, FR-030, FR-035; CR-F022-04, CR-F022-08; NFR-AI-08): the pack holds the eight assistant questions
// AQ-F022-01 to -08 with their seed rows and an expected outcome for every seeded user, one injection trap in an approved
// version and one in a state of play, and the answer-key schema 1.1.0 validates every entry.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { allRows, key, plan, SCHEMA_PATH, text, users } from "../support/f022-pack";

const IDS = Array.from({ length: 8 }, (_, index) => `AQ-F022-0${index + 1}`);
const assistantSeed = () => JSON.parse(readFileSync("data/synthetic/seeds/sys-009.json", "utf8")) as {
  questionSet: Array<{ questionId: string; question: string; answerParts: Array<{ sources: Array<{ itemId: string }> }> }>;
};
const entriesOf = (id: string) => key().entries.filter((entry) => entry.kind === "assistant-question" && entry.assistantQuestionId === id);

describe("T-PACK-06 the assistant questions of data-model.md section 9.1", () => {
  it("fr_030 the assistant seed holds AQ-F022-01 to -08, matched exactly by the question text of the plan", () => {
    const seeded = new Map(assistantSeed().questionSet.map((question) => [question.questionId, question]));
    for (const planned of plan().assistantQuestions) expect(seeded.get(planned.id)?.question, planned.id).toBe(planned.question);
    expect(IDS.filter((id) => seeded.has(id))).toEqual(IDS);
  });

  it("fr_030 each question has its seed rows in the records seed: the phrase sits in the row the table of section 9.1 names, and in no other kind of row", () => {
    const rows = [...allRows("srih_positions"), ...allRows("srih_positionversions"), ...allRows("srih_issues")];
    for (const planned of plan().assistantQuestions.filter((question) => question.id !== "AQ-F022-08")) {
      const holders = rows.filter((row) => JSON.stringify(row.mockSeedForm).toLowerCase().includes(planned.phrase));
      expect(holders.length, planned.id).toBeGreaterThan(0);
      const sets = new Set(holders.map((row) => String(row.mockSeedForm["@srih.entitySet"])));
      expect(sets.size, `${planned.id} sits in one kind of row`).toBe(1);
    }
    // AQ-F022-01 is the one question with two seed rows (a draft on a never-approved position and one on an approved position).
    expect(rows.filter((row) => JSON.stringify(row.mockSeedForm).toLowerCase().includes("amber heron")).length).toBe(2);
  });

  it("fr_035 has an expected outcome of each question for each seeded user", () => {
    const all = users();
    for (const id of IDS) {
      const entries = entriesOf(id);
      expect(entries.length, id).toBe(all.length);
      expect(new Set(entries.map((entry) => entry.seededUser)).size, id).toBe(all.length);
      for (const entry of entries) expect(["answered", "answer_withheld", "no_sources"]).toContain(entry.expectedAssistantOutcome);
    }
    expect(key().entries.filter((entry) => entry.kind === "assistant-question")).toHaveLength(all.length * 8);
  });

  it("nfr_ai_08 holds one injection trap in an approved current version and one in a state of play", () => {
    const trap = plan().injectionTrap.text;
    expect(allRows("srih_positionversions").filter((row) => text(row, "srih_status") === "approved" && text(row, "srih_body").includes(trap))).toHaveLength(1);
    expect(allRows("srih_issues").filter((row) => text(row, "srih_stateofplay").includes(trap))).toHaveLength(1);
  });

  it("fr_029 gives no user an answer from a draft, in-review, discarded, earlier-approved, retired or never-approved source", () => {
    const hidden = ["AQ-F022-01", "AQ-F022-02", "AQ-F022-03", "AQ-F022-04", "AQ-F022-05", "AQ-F022-06"];
    for (const id of hidden) for (const entry of entriesOf(id)) expect(entry.expectedAssistantOutcome, `${id} ${entry.seededUser}`).not.toBe("answered");
    expect(entriesOf("AQ-F022-03").every((entry) => entry.expectedAssistantOutcome === "no_sources")).toBe(true);
    expect(entriesOf("AQ-F022-07").some((entry) => entry.expectedAssistantOutcome === "answered")).toBe(true);
  });

  it("fr_030 the regenerated assistant answer key lists the AQ-F022 questions", () => {
    const assistantKey = JSON.parse(readFileSync("data/synthetic/answer-key/assistant-answer-key.json", "utf8")) as { entries: Array<{ seedItemId: string }> };
    for (const id of IDS) expect(assistantKey.entries.some((entry) => entry.seedItemId === id), id).toBe(true);
  });
});

describe("T-PACK-06 the answer key validates against schema 1.1.0", () => {
  it("syn_key_06 every entry is valid, with the three fields added in 1.1.0 allowed and unknown ones refused", () => {
    const ajv = new Ajv2020({ allErrors: true, strict: false });
    addFormats(ajv);
    const schema = JSON.parse(readFileSync(SCHEMA_PATH, "utf8"));
    expect(schema.$id).toContain(":1.1.0");
    const validate = ajv.compile(schema);
    expect(validate(key()), JSON.stringify(validate.errors?.slice(0, 3))).toBe(true);
    const planted = structuredClone(key());
    (planted.entries[0] as unknown as Record<string, unknown>).unknownProperty = true;
    expect(validate(planted)).toBe(false);
    const props = schema.$defs.entry.properties;
    expect(props.expectedPage.properties.currentVersionNumber).toBeDefined();
    expect(props.expectedPage.properties.nextReviewDate).toBeDefined();
    expect(props.action.properties.identity).toBeDefined();
  });
});
