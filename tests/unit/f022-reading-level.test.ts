// F-022 T065 (NFR-002 "about a Year 8 reading level"; T-WORDS-01): each sentence the issue and library screens say scores at most Flesch-Kincaid grade 8.
// The count is a repeatable check, not a reading: the reading of the whole screens stays a manual G5 review item (implementation-notes.md).
import { describe, expect, it } from "vitest";
import {
  APPROVAL_WORDS, ISSUE_WORDS, LIBRARY_WORDS, NOT_LINKED_WORDS, REFUSAL_WORDS, STATE_OF_PLAY_HINT, linkTargetNotFoundWords,
} from "../../apps/web/src/features/message-library/library-messages";
import { readingGradeOf, syllablesOf } from "../support/reading-grade";

const MAX_GRADE = 8;
/** A label of fewer words is not a sentence, so the formula says nothing of it. */
const MIN_WORDS = 4;

/** The sentences of each list, one at a time (a label of one or two words scores as one sentence). */
const SCREEN_WORDS: Array<[string, string]> = [
  ...Object.entries(REFUSAL_WORDS), ...Object.entries(LIBRARY_WORDS), ...Object.entries(APPROVAL_WORDS), ...Object.entries(ISSUE_WORDS),
  ...Object.entries(NOT_LINKED_WORDS), ["stateOfPlayHint", STATE_OF_PLAY_HINT], ["linkTargetNotFound", linkTargetNotFoundWords("Person")],
]
  .map(([name, text]): [string, string] => [name, String(text)])
  .filter(([, text]) => text.split(/\s+/).length >= MIN_WORDS);

describe("T065 the grade counter", () => {
  it("nfr_002 counts syllables by vowel groups and scores a plain sentence low and a dense one high", () => {
    expect(syllablesOf("cat")).toBe(1);
    expect(syllablesOf("approve")).toBe(2);
    expect(syllablesOf("organisation")).toBeGreaterThanOrEqual(4);
    expect(readingGradeOf("Ask the owner. Try again.")).toBeLessThan(4);
    expect(readingGradeOf("Notwithstanding organisational responsibilities, administrative authorisation necessitates comprehensive documentation.")).toBeGreaterThan(14);
  });
});

describe("T065 the screen words read at about Year 8 or lower (NFR-002)", () => {
  it("nfr_002 there are words to score", () => {
    expect(SCREEN_WORDS.length).toBeGreaterThan(25);
  });

  it.each(SCREEN_WORDS)("nfr_002 %s scores at most grade 8", (name, text) => {
    expect(readingGradeOf(text), `${name}: ${text}`).toBeLessThanOrEqual(MAX_GRADE);
  });
});
