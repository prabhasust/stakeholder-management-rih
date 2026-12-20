// F-021 T109 (NFR-002; contracts/commitment-screens-ui.md UI-02, UI-06): every word a commitment screen shows reads at Year 8 or
// below. The texts are the messages in `commitment-messages.ts` (each constant, each success, each refusal for each door and
// problem kind), the words of `commitment-display.ts`, and every label, heading, button and sentence written in the screens'
// source files. The grade is the Flesch-Kincaid grade level, worked out for each text on its own:
//   grade = 0.39 × (words ÷ sentences) + 11.8 × (syllables ÷ words) − 15.59
// A syllable is counted as a group of vowels (a, e, i, o, u, y), less one for a final silent "e"; every word has at least one.
// The test fails for any text above grade 8, and when it read no texts. It was written first and seen to fail on the planted
// long sentence below (the "checker" describe) before the real texts were read.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  COMMITMENT_WORDS, commitmentSaveMessage, commitmentSuccessWords, requiredWords, tooLongWords, type CommitmentWriteDoor,
} from "../../apps/web/src/features/commitments/commitment-messages";
import { dueMarkOf, removalShown, sensitivityShown, statusShown, teamWord } from "../../apps/web/src/features/commitments/commitment-display";
import type { ProblemKind } from "../../apps/web/src/shared/records/problem-messages";

const MOST_ALLOWED_GRADE = 8;

function syllablesOf(word: string): number {
  const letters = word.toLowerCase().replace(/[^a-z]/g, "");
  if (letters === "") return 0;
  const groups = letters.match(/[aeiouy]+/g)?.length ?? 0;
  const silentE = /[^aeiouy]e$/.test(letters) && !/le$/.test(letters) ? 1 : 0;
  return Math.max(1, groups - silentE);
}

/** The Flesch-Kincaid grade of one text. Text with no word has no grade (null). */
export function gradeOf(text: string): number | null {
  const words = text.split(/\s+/).filter((word) => /[a-z0-9]/i.test(word));
  if (words.length === 0) return null;
  const sentences = Math.max(1, text.split(/[.!?]+(?:\s|$)/).filter((part) => /[a-z0-9]/i.test(part)).length);
  const syllables = words.reduce((total, word) => total + Math.max(1, syllablesOf(word)), 0);
  return 0.39 * (words.length / sentences) + 11.8 * (syllables / words.length) - 15.59;
}

/**
 * The grade formula is made for running text: on a one-word label it measures nothing but the word's length ("Cancelled" would
 * grade 20). So a text of fewer than six words, which is a label or a button, is held to a plainer rule: no word of five or more
 * syllables. A text of six words or more is graded.
 */
const FEWEST_WORDS_TO_GRADE = 6;
const MOST_SYLLABLES_IN_A_LABEL_WORD = 4;

/** The texts that fail, each with why. */
function tooHard(texts: readonly string[]): string[] {
  return texts.flatMap((text) => {
    const words = text.split(/\s+/).filter((word) => /[a-z0-9]/i.test(word));
    if (words.length < FEWEST_WORDS_TO_GRADE) {
      const long = words.find((word) => syllablesOf(word) > MOST_SYLLABLES_IN_A_LABEL_WORD);
      return long === undefined ? [] : [`long word "${long}": ${text}`];
    }
    const grade = gradeOf(text);
    return grade !== null && grade > MOST_ALLOWED_GRADE ? [`${grade.toFixed(1)}: ${text}`] : [];
  });
}

const DOORS: CommitmentWriteDoor[] = [
  "createCommitment", "updateCommitment", "changeCommitmentStatus", "changeCommitmentOwner", "changeConsultedAndInformed",
  "addCommitmentPersonLink", "endCommitmentPersonLink", "removeCommitment", "restoreCommitment", "deleteCommitment",
];
const KINDS: ProblemKind[] = ["not_allowed", "not_found", "bad_request", "conflict", "unavailable", "throttled", "outcome_unknown"] as ProblemKind[];
const FIELDS = ["owner", "consulted", "informed", "closureNote", "state", "people", "sourceInteraction", "dueDate", "title", "status", "madeBy", "description"];

function messageTexts(): string[] {
  const texts: string[] = [...Object.values(COMMITMENT_WORDS)];
  // The fields the forms name when one is empty or too long; the field names the screen has no label for are not used this way.
  for (const field of ["title", "dueDate", "madeBy", "owner", "closureNote", "status"]) texts.push(requiredWords(field), tooLongWords(field, 2000));
  for (const success of [
    { outcome: "closed" }, { outcome: "cancelled" }, { outcome: "reopened" }, { outcome: "restored" },
    ...(["overdue", "open", "in-progress", "done"] as const).map((column) => ({ outcome: "moved" as const, column })),
  ] as const) texts.push(commitmentSuccessWords(success));
  for (const door of DOORS) {
    for (const kind of KINDS) {
      texts.push(...commitmentSaveMessage({ kind }, door).lines);
      for (const field of FIELDS) {
        for (const situation of [{}, { empty: true }, { toStatus: "cancelled" as const }, { toStatus: "done" as const }, { wrongSide: "client" as const }, { retiredRole: true }]) {
          texts.push(...commitmentSaveMessage({ kind, field }, door, situation).lines);
        }
      }
    }
  }
  return [...new Set(texts)];
}

function displayTexts(): string[] {
  const texts: string[] = [];
  for (const status of ["open", "in-progress", "done", "cancelled"] as const) texts.push(statusShown(status).word);
  for (const state of ["overdue", "due-soon", "none"] as const) texts.push(dueMarkOf(state)?.word ?? "");
  for (const removal of ["soft-deleted", "archived"] as const) texts.push(removalShown(removal as never).word);
  for (const level of ["general", "sensitive", "restricted"] as const) texts.push(sensitivityShown(level).word);
  for (const team of ["network", "retail-facing"]) texts.push(teamWord(team));
  return texts.filter((text) => text !== "");
}

const SCREEN_FOLDER = "apps/web/src/features/commitments";
const WORDS_ATTRIBUTE = /\b(?:label|title|placeholder|aria-label|text|description|heading|emptyText)="([^"{}]+)"/g;
/** Text written between tags: it starts with a letter and holds no code. */
const JSX_TEXT = />\s*([A-Za-z][^<>{}=;]*[A-Za-z.?!:'’])\s*</g;

/** Every label, heading, button word and sentence written in the screens' source files. */
function screenTexts(): string[] {
  const texts = new Set<string>();
  for (const file of readdirSync(SCREEN_FOLDER).filter((name) => name.endsWith(".tsx") && !name.endsWith(".test.tsx"))) {
    const source = readFileSync(`${SCREEN_FOLDER}/${file}`, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    for (const match of source.matchAll(WORDS_ATTRIBUTE)) texts.add(match[1].trim());
    for (const match of source.matchAll(JSX_TEXT)) texts.add(match[1].replace(/\s+/g, " ").trim());
  }
  return [...texts].filter((text) => /[a-z]/i.test(text) && text.split(/\s+/).length <= 80);
}

describe("the checker", () => {
  it("gives a plain short sentence a low grade and a long one with long words a high grade", () => {
    expect(gradeOf("Add a reason for cancelling.")).toBeLessThan(MOST_ALLOWED_GRADE);
    const planted = "Notwithstanding the aforementioned administrative considerations, the responsible officer must demonstrate comprehensive justification regarding discontinuation of outstanding obligations.";
    expect(gradeOf(planted)).toBeGreaterThan(MOST_ALLOWED_GRADE);
    expect(tooHard([planted])).toHaveLength(1);
  });

  it("has no grade for text with no word", () => {
    expect(gradeOf("—")).toBeNull();
  });
});

describe("NFR-002 every commitment text reads at Year 8 or below", () => {
  it("the messages (UI-06) are read, and none is above grade 8", () => {
    const texts = messageTexts();
    expect(texts.length).toBeGreaterThan(20);
    expect(tooHard(texts)).toEqual([]);
  });

  it("the words of the display helpers are read, and none is above grade 8", () => {
    const texts = displayTexts();
    expect(texts.length).toBeGreaterThan(8);
    expect(tooHard(texts)).toEqual([]);
  });

  it("the labels, headings, buttons and sentences in the screens (UI-02) are read, and none is above grade 8", () => {
    const texts = screenTexts();
    expect(texts.length).toBeGreaterThan(40);
    expect(tooHard(texts)).toEqual([]);
  });
});
