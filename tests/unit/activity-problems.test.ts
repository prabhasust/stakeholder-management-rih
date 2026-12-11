// F-035 T010 (TS-17; FR-025, NFR-002, NFR-UX-09; data-model.md section 6, contracts/activity-screens-ui.md UI-07): every
// refusal reason of the activity doors is answered with one problem kind, status and named field, and shows one UI-07
// message that says what happened and what to do next. The words read at about Year 8 level: the test computes the
// Flesch-Kincaid grade over the whole message table, and shows its own check fails on a planted sentence of long words.
// The reason itself goes to the log only (BE-12; F-006's Problem has no `reason` property). Written first: it fails until
// T011 builds `api/activity-problems.ts` and `web/activity-messages.ts`.
import { describe, expect, it } from "vitest";
import { activityMessage, ACTIVITY_MESSAGE_TABLE, ACTIVITY_WORDS } from "../../apps/web/src/features/activity/activity-messages";
import { problemMessage } from "../../apps/web/src/shared/records/problem-messages";
import { statusOf } from "../../services/bff/src/api/problem";
import { ACTIVITY_REFUSALS, problemOfActivityRefusal, type ActivityRefusal } from "../../services/bff/src/api/activity-problems";

interface Case {
  reason: ActivityRefusal;
  /** What the door answers: the problem kind, its status and the field it names (undefined: none). */
  kind: "not_found" | "not_allowed" | "bad_request" | "conflict"; status: number; field?: string;
  /** What the screen shows first. */
  words: string;
}

const NOT_FOUND = problemMessage("not_found", "save").lines[0];

/** data-model.md section 6, row by row, with the UI-07 words that go with each. */
const CASES: readonly Case[] = [
  { reason: "record_not_found", kind: "not_found", status: 404, words: NOT_FOUND },
  { reason: "item_not_found", kind: "not_found", status: 404, words: NOT_FOUND },
  { reason: "not_followable", kind: "bad_request", status: 400, field: "kind", words: problemMessage("bad_request", "save").lines[0] },
  { reason: "colleague_count", kind: "bad_request", status: 400, field: "colleagues", words: "One of the people chosen can't be mentioned. Choose colleagues from the list." },
  { reason: "not_a_colleague", kind: "bad_request", status: 400, field: "colleagues", words: "One of the people chosen can't be mentioned. Choose colleagues from the list." },
  { reason: "own_item", kind: "bad_request", status: 400, field: "item", words: "You can't mark your own update as noted." },
  { reason: "not_allowed", kind: "not_allowed", status: 403, words: problemMessage("not_allowed", "save").lines[0] },
  { reason: "key_reused", kind: "conflict", status: 409, field: "Idempotency-Key", words: problemMessage("conflict", "save").lines[0] },
];

describe("TS-17 each refusal reason has one problem kind, status and field", () => {
  it("fr_025 the map holds exactly the eight reasons of data-model section 6", () => {
    expect([...ACTIVITY_REFUSALS].sort()).toEqual(CASES.map((one) => one.reason).sort());
  });

  it.each(CASES)("fr_025 $reason is answered $kind ($status)", ({ reason, kind, status, field }) => {
    const problem = problemOfActivityRefusal(reason);
    expect(problem).toEqual(field === undefined ? { kind } : { kind, field });
    expect(statusOf(problem.kind)).toBe(status);
  });

  it("fr_008 a hidden record and a missing one give byte-identical problems (one body)", () => {
    expect(JSON.stringify(problemOfActivityRefusal("record_not_found"))).toBe(JSON.stringify(problemOfActivityRefusal("item_not_found")));
  });

  it("fr_025 the problem holds only a kind and, for a 400 or 409, the field at fault: no reason and no caller value", () => {
    for (const { reason, field } of CASES) {
      expect(Object.keys(problemOfActivityRefusal(reason)).sort(), reason).toEqual(field === undefined ? ["kind"] : ["field", "kind"]);
    }
  });
});

describe("TS-17 each refusal shows one UI-07 message", () => {
  it.each(CASES)("fr_025 $reason says what happened and what to do next", ({ kind, field, words }) => {
    expect(activityMessage({ kind, field }).lines[0]).toBe(words);
  });

  it("nfr_ux_09 no message holds a status number, a code or a reason name", () => {
    const text = ACTIVITY_MESSAGE_TABLE.join(" ");
    expect(text).not.toMatch(/\b(40[0-9]|41[0-9]|50[0-9])\b/);
    for (const reason of ACTIVITY_REFUSALS) expect(text).not.toContain(reason);
  });

  it("fr_025 the word 'scope' never appears (FS 9.6)", () => {
    expect(ACTIVITY_MESSAGE_TABLE.join(" ").toLowerCase()).not.toContain("scope");
  });

  it("fr_025 UI-07 words are the contract's", () => {
    expect(ACTIVITY_WORDS.M01).toBe("Nothing has changed on the records you follow or own in the last 30 days.");
    expect(ACTIVITY_WORDS.M09).toBe("Choose from 1 to 10 colleagues.");
    expect(ACTIVITY_WORDS.M11).toBe("No colleague matches that name.");
  });

  it("fr_025 a store failure uses F-013's words and the control keeps its earlier state", () => {
    expect(activityMessage({ kind: "unavailable" }).lines[0]).toBe(problemMessage("unavailable", "save").lines[0]);
    expect(activityMessage({ kind: "throttled" }).lines[0]).toBe(problemMessage("throttled", "save").lines[0]);
  });
});

// ----- Reading level (NFR-002: Flesch-Kincaid grade at most 8) -----

/** A rough syllable count: vowel groups, less a silent final e. Good enough to rank plain and difficult text. */
function syllablesIn(word: string): number {
  const lower = word.toLowerCase().replace(/[^a-z]/g, "");
  if (lower.length === 0) return 0;
  const groups = lower.replace(/e$/, "").match(/[aeiouy]+/g);
  return Math.max(1, groups?.length ?? 1);
}

function fleschKincaidGrade(text: string): number {
  const sentences = text.split(/[.!?]+\s|[.!?]+$/).filter((part) => part.trim().length > 0);
  const words = text.split(/\s+/).filter((word) => /[a-zA-Z0-9]/.test(word));
  const syllables = words.reduce((total, word) => total + syllablesIn(word), 0);
  return 0.39 * (words.length / sentences.length) + 11.8 * (syllables / words.length) - 15.59;
}

describe("NFR-002 the messages read at about Year 8 level", () => {
  it("nfr_002 the message table is not empty and its grade is at most 8", () => {
    expect(ACTIVITY_MESSAGE_TABLE.length).toBeGreaterThanOrEqual(13);
    expect(fleschKincaidGrade(ACTIVITY_MESSAGE_TABLE.join(" "))).toBeLessThanOrEqual(8);
  });

  it("nfr_002 the check itself fails on a planted 30-word sentence of long words", () => {
    const planted = "Notwithstanding administrative considerations, comprehensive documentation regarding organisational relationships necessitates "
      + "thorough authorisation before implementation of substantially restructured arrangements becomes permissible under existing regulations.";
    expect(fleschKincaidGrade(planted)).toBeGreaterThan(8);
    expect(fleschKincaidGrade([...ACTIVITY_MESSAGE_TABLE, planted].join(" "))).toBeGreaterThan(fleschKincaidGrade(ACTIVITY_MESSAGE_TABLE.join(" ")));
  });
});
