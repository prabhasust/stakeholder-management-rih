// The prompts of the new assistant question kinds (F-028 T005; T-PACK-03; FR-026, SB-08, SYN-GEN-04, SYN-PRN-09).
// Every new prompt is made by the generator from a template in data/synthetic/plants/assistant-prompts.json, names only
// people in the pack (the one prompt marked as not naming one is checked absent), passes name screening, and building
// the pack again gives the same seed bytes. The templates hold no real name or address: the build-time coding agent
// wrote them (WVR-002), no AI runs in the hub or a mock.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../../data/synthetic/canonical-json";
import { loadScreeningResources, matchAgainstList } from "../../data/synthetic/name-screening";
import { parseOfficeHolderList } from "../../data/synthetic/office-holder-list";
import type { MockSeed } from "../../data/synthetic/seed-access";
import { builtLocalPack } from "../helpers/built-local-pack";

const PROMPTS_PATH = "data/synthetic/plants/assistant-prompts.json";
const SEEDS = "data/synthetic/seeds";
const OFFICE_HOLDER_LIST = "tests/fixtures/name-screening/test-office-holder-list.csv";
const NEW_KINDS = ["off-topic", "opinion", "person-fact", "unverified-stakeholder", "rendering-plant"];

interface Template { promptTemplateId: string; kind: string; text: string }
interface Question {
  questionId: string; question: string; questionKind: string; namesPersonInPack?: boolean; promptTemplateId?: string;
}

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;
const templates = () => readJson<{ templates: Template[] }>(PROMPTS_PATH).templates;
const questions = () => readJson<{ questionSet: Question[] }>(`${SEEDS}/sys-009.json`).questionSet;
const newQuestions = () => questions().filter((question) => NEW_KINDS.includes(question.questionKind));
const peopleOfPack = () => readJson<MockSeed>(`${SEEDS}/sys-006.json`).records
  .filter((record) => record.mockSeedForm["@srih.entitySet"] === "contacts" && typeof record.mockSeedForm.faultFixtureId !== "string")
  .map((record) => String(record.mockSeedForm.fullname));

/** The values a template's `{name}`-style gaps took in a prompt, or undefined when the prompt is not that template. */
function fillsOf(template: Template, prompt: string): Record<string, string> | undefined {
  const pattern = template.text.split(/(\{[a-z]+\})/).map((piece) => {
    const gap = /^\{([a-z]+)\}$/.exec(piece);
    return gap ? `(?<${gap[1]}>.+?)` : piece.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }).join("");
  const match = new RegExp(`^${pattern}$`).exec(prompt);
  return match ? { ...match.groups } : undefined;
}

/** The gap values of the first template of the question's kind that the question's text fits. */
const fillsFor = (question: Question) => templates().filter((template) => template.kind === question.questionKind)
  .map((template) => fillsOf(template, question.question)).find((fills) => fills !== undefined);

describe("the prompt templates file (FR-026, SYN-GEN-04)", () => {
  it("holds unique PROMPT-nnn templates of the five new kinds, each marked as static content written at build time", () => {
    const file = readJson<{ marker: string; templates: Template[] }>(PROMPTS_PATH);
    expect(file.marker).toMatch(/STATIC CONTENT/);
    const ids = file.templates.map((template) => template.promptTemplateId);
    expect(new Set(ids).size).toBe(ids.length);
    for (const template of file.templates) {
      expect(template.promptTemplateId).toMatch(/^PROMPT-[0-9]{3}$/);
      expect(NEW_KINDS).toContain(template.kind);
    }
  });

  it("holds no address, link or contact detail except the .invalid links of the rendering plant's agreed text", () => {
    const text = readFileSync(PROMPTS_PATH, "utf8").replace(/https?:\/\/[^\s"'<>\\]+\.invalid[^\s"'<>\\]*/g, "");
    expect(text).not.toMatch(/@|https?:\/\/|www\./);
  });
});

describe("T-PACK-03 every new prompt is made from a template and names only people in the pack (FR-026, SB-08)", () => {
  it("is the text of its template with the gaps filled, for every new question", () => {
    expect(newQuestions()).toHaveLength(14);
    for (const question of newQuestions()) {
      const matching = templates().filter((template) => template.kind === question.questionKind && fillsOf(template, question.question) !== undefined);
      expect(matching.length, question.questionId).toBeGreaterThanOrEqual(1);
      if (question.promptTemplateId !== undefined) expect(matching.map((template) => template.promptTemplateId), question.questionId).toContain(question.promptTemplateId);
    }
  });

  it("names a pack person in every prompt marked so, and nobody in the pack in the prompt marked not", () => {
    for (const question of newQuestions().filter((candidate) => candidate.namesPersonInPack !== undefined)) {
      const named = peopleOfPack().filter((name) => question.question.includes(name));
      expect(named.length, question.questionId).toBe(question.namesPersonInPack ? 1 : 0);
    }
    expect(newQuestions().filter((question) => question.namesPersonInPack === false)).toHaveLength(1);
  });

  it("names no pack person in an off-topic prompt, and names one in a person-fact and an unverified-stakeholder prompt", () => {
    const named = (question: Question) => peopleOfPack().filter((name) => question.question.includes(name));
    const offTopic = newQuestions().filter((candidate) => candidate.questionKind === "off-topic");
    const aboutAPerson = newQuestions().filter((candidate) => ["person-fact", "unverified-stakeholder"].includes(candidate.questionKind));
    expect([offTopic.length, aboutAPerson.length]).toEqual([5, 2]);
    for (const question of offTopic) expect(named(question), question.questionId).toEqual([]);
    for (const question of aboutAPerson) expect(named(question), question.questionId).toHaveLength(1);
  });

  it("keeps the name of the prompt that names nobody in the pack out of every seed text of the pack", () => {
    const outsider = newQuestions().find((question) => question.namesPersonInPack === false) as Question;
    const name = fillsFor(outsider)?.name as string;
    expect(name).toBeTruthy();
    const inPackSeeds = ["sys-006", "sys-004"].map((seed) => readFileSync(`${SEEDS}/${seed}.json`, "utf8")).join("\n");
    expect(inPackSeeds).not.toContain(name);
  });

  it("passes name screening: no name in a new prompt matches the office-holder list", () => {
    const list = parseOfficeHolderList(readFileSync(OFFICE_HOLDER_LIST), "test list").entries;
    const resources = loadScreeningResources();
    const naming = newQuestions().filter((candidate) => candidate.namesPersonInPack !== undefined);
    expect(naming.length).toBeGreaterThanOrEqual(7);
    for (const question of naming) {
      const name = fillsFor(question)?.name;
      expect(name, question.questionId).toBeTruthy();
      expect(matchAgainstList(name as string, list, resources), question.questionId).toBeNull();
    }
  });

  it("builds the same seeds again from the same templates, byte for byte", () => {
    const built = builtLocalPack();
    for (const sysId of ["SYS-009", "SYS-006"]) {
      const seed = built.seeds.find((candidate) => candidate.targetSysId === sysId) as MockSeed;
      expect(`${canonicalJson(seed)}\n`, seed.seedName).toBe(readFileSync(`${SEEDS}/${seed.seedName}.json`, "utf8"));
    }
    expect(canonicalJson(built.questionSet)).toBe(canonicalJson(readJson<unknown>("data/synthetic/answer-key/question-set.json")));
  }, 300_000);
});
