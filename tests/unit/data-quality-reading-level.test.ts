// F-031 T104 (FR-028, NFR-UX-09, NFR-UX-10): every message, label, heading and button word of the Data quality, record section, digest page and
// profile card is plain words: a Year 8 reading level (grade 8 or lower), and each error says what happened and what to do next.
// The grade is the Flesch-Kincaid grade level: 0.39 x (words per sentence) + 11.8 x (syllables per word) - 15.59. A syllable is counted as a
// group of vowels (a trailing silent "e" is not one), the usual quick count. The formula is meant for running text, so it is applied to
// text of 8 words or more; a shorter text is a label or a heading, and a label is judged word by word: no word of more than 4 syllables.
// The texts are read from the words modules and from the quoted wording of the screen contract, and the test fails when it read none.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DATA_QUALITY_MESSAGE_TABLE, DATA_QUALITY_WORDS, dataQualityMessage } from "../../apps/web/src/shared/data-quality/data-quality-words";
import { CHOICE_WORDS, DIGEST_WORDS } from "../../apps/web/src/features/digest/digest-words";

const MAXIMUM_GRADE = 8;
const SHORTEST_RUNNING_TEXT = 8;
const MOST_SYLLABLES_IN_A_LABEL_WORD = 4;

export function syllablesOf(word: string): number {
  const letters = word.toLowerCase().replace(/[^a-z]/g, "");
  if (letters.length === 0) return 0;
  const groups = letters.replace(/e$/, "").match(/[aeiouy]+/g);
  return Math.max(1, groups?.length ?? 1);
}

const wordsOf = (text: string): string[] => text.split(/\s+/).filter((word) => /[A-Za-z]/.test(word));
const sentencesOf = (text: string): number => Math.max(1, text.split(/[.!?]+(?:\s|$)/).filter((part) => /[A-Za-z]/.test(part)).length);

/** The Flesch-Kincaid grade of a running text. */
export function gradeOf(text: string): number {
  const words = wordsOf(text);
  const syllables = words.reduce((total, word) => total + syllablesOf(word), 0);
  return 0.39 * (words.length / sentencesOf(text)) + 11.8 * (syllables / words.length) - 15.59;
}

/** What is wrong with a text, or undefined when it reads plainly. */
export function readingProblemOf(text: string): string | undefined {
  const words = wordsOf(text);
  if (words.length >= SHORTEST_RUNNING_TEXT) {
    const grade = gradeOf(text);
    return grade > MAXIMUM_GRADE ? `grade ${grade.toFixed(1)}` : undefined;
  }
  const long = words.find((word) => syllablesOf(word) > MOST_SYLLABLES_IN_A_LABEL_WORD);
  return long === undefined ? undefined : `the word "${long}" has more than ${MOST_SYLLABLES_IN_A_LABEL_WORD} syllables`;
}

/** The wording the screen contract quotes (UI-02 to UI-09), with each {placeholder} read as a plain word. */
function contractTexts(): string[] {
  const contract = readFileSync("specs/031-data-quality-stewardship-and/contracts/data-quality-screens-ui.md", "utf8");
  return [...contract.matchAll(/"([^"\n]{3,400})"/g)].map((match) => match[1].replace(/\{[^}]*\}/g, "date")).filter((text) => /[A-Za-z]{3}/.test(text))
    // A quoted key or file name ("data-quality") is code, not wording a user reads.
    .filter((text) => /^[A-Z]/.test(text) || text.includes(" "));
}

const stringValues = (table: Record<string, unknown>): string[] => Object.values(table).filter((value): value is string => typeof value === "string");

const TEXTS: string[] = [
  ...DATA_QUALITY_MESSAGE_TABLE, ...stringValues(DIGEST_WORDS), ...stringValues(CHOICE_WORDS), ...contractTexts(),
  ...(["bad_request", "not_allowed", "not_found", "conflict", "unavailable"] as const).flatMap((kind) => dataQualityMessage({ kind }, "read").lines),
];

describe("NFR-UX-09 every word on the F-031 screens reads at Year 8 or lower", () => {
  it("nfr_ux_09 the check reads a good number of texts (a check that read none proves nothing)", () => {
    expect(TEXTS.length).toBeGreaterThan(40);
  });

  it("nfr_ux_09 the check finds a planted long sentence and a planted long word", () => {
    expect(readingProblemOf("Notwithstanding the aforementioned considerations, administrators should familiarise themselves comprehensively with organisational responsibilities beforehand.")).toBeDefined();
    expect(readingProblemOf("Institutionalisation")).toBeDefined();
    expect(readingProblemOf("Someone else changed this record a moment ago. It has been reloaded.")).toBeUndefined();
  });

  it("nfr_ux_09 no text is above grade 8, and no label has a word of more than 4 syllables", () => {
    const found = TEXTS.map((text) => ({ text, problem: readingProblemOf(text) })).filter((entry) => entry.problem !== undefined);
    expect(found.map((entry) => `${entry.problem}: ${entry.text}`)).toEqual([]);
  });
});

describe("NFR-UX-10 an error says what happened and what to do next", () => {
  const ERRORS: Array<[string, string]> = [
    ["stewardNotEligible", DATA_QUALITY_WORDS.stewardNotEligible],
    ["recertifyConflict", DATA_QUALITY_WORDS.recertifyConflict],
    ["settingsUnavailable", DATA_QUALITY_WORDS.settingsUnavailable],
    ["digest settings load", CHOICE_WORDS.loadFailed],
  ];

  it.each(ERRORS)("nfr_ux_10 %s names what happened and then what to do", (_name, text) => {
    const sentences = text.split(/(?<=[.!?])\s+/).filter((part) => part !== "");
    expect(sentences.length, text).toBeGreaterThanOrEqual(2);
    expect(sentences.at(-1), `the last sentence of "${text}" says what to do`).toMatch(/\b(try|choose|open|reload|ask|check|wait)\b|has been reloaded|told/i);
  });

  it("nfr_ux_09 no text holds a code, a status number, an identifier or the word scope", () => {
    for (const text of TEXTS) {
      expect(text, text).not.toMatch(/\b[A-Z]{2,}-\d+\b|\b(4|5)\d\d\b|[0-9a-f]{8}-[0-9a-f]{4}|\bscope\b/i);
    }
  });
});
