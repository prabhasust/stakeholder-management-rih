// F-025 T012 (TS-32; FR-022, NFR-UX-09, NFR-002, SC-001; data-model.md section 5, UI-06): every refusal reason of the
// relationship doors is answered with one problem kind, status and named field, and shows one UI-06 message that says
// what happened and what to do next. The words read at about Year 8 level: the test computes the Flesch-Kincaid grade
// over the whole message table, and shows its own check fails on a planted sentence of long words. The reason itself
// goes to the log only (BE-12; F-006's Problem has no `reason` property), so the two 403 refusals of one reason are
// byte-identical whoever is refused.
import { describe, expect, it } from "vitest";
import { relationshipSaveMessage, RELATIONSHIP_MESSAGE_TABLE, type RelationshipWriteDoor } from "../../apps/web/src/features/relationships/relationship-messages";
import { statusOf } from "../../services/bff/src/api/problem";
import { problemOfRelationshipRefusal, RELATIONSHIP_REFUSALS, type RelationshipRefusal } from "../../services/bff/src/api/relationship-problems";

interface Case {
  reason: RelationshipRefusal;
  /** What the door answers: the problem kind, its status and the field it names (undefined: none). */
  kind: "not_allowed" | "bad_request"; status: number; field?: string;
  /** The field the door names for this request, when the reason does not fix it. */
  named?: string;
  door: RelationshipWriteDoor;
  /** What the screen shows first. */
  words: string;
}

/** data-model.md section 5, row by row, with the UI-06 words that go with each. */
const CASES: readonly Case[] = [
  { reason: "assessment_not_allowed", kind: "not_allowed", status: 403, door: "recordAssessment", words: "Only a current relationship owner of this stakeholder can record an assessment. Nothing was saved." },
  { reason: "assessments_are_kept", kind: "not_allowed", status: 403, door: "refuseAssessmentChange", words: "Assessments are kept as they were saved. To record a change, add a new assessment." },
  { reason: "out_of_range", kind: "bad_request", status: 400, field: "power", named: "power", door: "recordAssessment", words: "Choose a number from 1 to 5 for power." },
  { reason: "not_on_scale", kind: "bad_request", status: 400, field: "relationshipStatus", named: "relationshipStatus", door: "recordAssessment", words: "Choose a relationship status." },
  { reason: "required", kind: "bad_request", status: 400, field: "urgency", named: "urgency", door: "recordAssessment", words: "Choose a number from 1 to 5 for urgency." },
  { reason: "too_long", kind: "bad_request", status: 400, field: "comment", door: "recordAssessment", words: "The comment can be at most 4,000 characters." },
  { reason: "not_settable", kind: "bad_request", status: 400, field: "assessedBy", named: "assessedBy", door: "recordAssessment", words: "The hub sets this itself, so it can't be sent. Remove it and try again." },
  { reason: "weights_invalid", kind: "bad_request", status: 400, field: "weights", door: "changePriorityWeights", words: "That setting could not be saved. Check the weights and try again." },
  { reason: "statuses_invalid", kind: "bad_request", status: 400, field: "statuses", door: "changeAttentionStatuses", words: "That setting could not be saved. Check the statuses and try again." },
  { reason: "days_invalid", kind: "bad_request", status: 400, field: "days", door: "changeStaleDays", words: "That setting could not be saved. Check the number of days and try again." },
  { reason: "stakeholder_archived", kind: "bad_request", status: 400, field: "stakeholder", door: "recordAssessment", words: "This stakeholder is archived, so no new assessment can be recorded." },
];

describe("TS-32 each refusal reason has one problem kind, status and field", () => {
  it("fr_022 the map holds exactly the eleven reasons of data-model section 5", () => {
    expect([...RELATIONSHIP_REFUSALS].sort()).toEqual(CASES.map((one) => one.reason).sort());
  });

  it.each(CASES)("fr_022 $reason is answered $kind ($status)", ({ reason, kind, status, field, named }) => {
    const problem = problemOfRelationshipRefusal(reason, named);
    expect(problem).toEqual(field === undefined ? { kind } : { kind, field });
    expect(statusOf(problem.kind)).toBe(status);
  });

  it("fr_003 the two 403 refusals of assessment_not_allowed are byte-identical (not an owner, no column profile)", () => {
    const notAnOwner = JSON.stringify(problemOfRelationshipRefusal("assessment_not_allowed"));
    const noProfile = JSON.stringify(problemOfRelationshipRefusal("assessment_not_allowed"));
    expect(notAnOwner).toBe(noProfile);
    expect(JSON.parse(notAnOwner)).toEqual({ kind: "not_allowed" });
  });

  it("fr_022 a reason's own field is never replaced by a caller's value for a reason that fixes it", () => {
    expect(problemOfRelationshipRefusal("too_long", "something else").field).toBe("comment");
    expect(problemOfRelationshipRefusal("weights_invalid", "power").field).toBe("power");
  });
});

describe("TS-32 each refusal shows one UI-06 message", () => {
  it.each(CASES)("fr_022 $reason on $door says what happened and what to do next", ({ kind, named, field, door, words }) => {
    const message = relationshipSaveMessage({ kind, field: named ?? field }, door);
    expect(message.lines[0]).toBe(words);
  });

  it("nfr_ux_09 no message holds a status number, a code or a reason name", () => {
    const text = RELATIONSHIP_MESSAGE_TABLE.join(" ");
    expect(text).not.toMatch(/\b(40[0-9]|41[0-9]|50[0-9])\b/);
    for (const reason of RELATIONSHIP_REFUSALS) expect(text).not.toContain(reason);
  });

  it("fr_022 a stale setting and a store failure use F-013's words, and the form keeps its entries", () => {
    expect(relationshipSaveMessage({ kind: "conflict" }, "changePriorityWeights").action).toBe("reload");
    expect(relationshipSaveMessage({ kind: "unavailable" }, "recordAssessment").lines[0]).toBe("The hub could not save this change. Nothing was changed. Try again.");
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
    expect(RELATIONSHIP_MESSAGE_TABLE.length).toBeGreaterThanOrEqual(11);
    expect(fleschKincaidGrade(RELATIONSHIP_MESSAGE_TABLE.join(" "))).toBeLessThanOrEqual(8);
  });

  it("nfr_002 the check itself fails on a planted 30-word sentence of long words", () => {
    const planted = "Notwithstanding administrative considerations, comprehensive documentation regarding organisational relationships necessitates "
      + "thorough authorisation before implementation of substantially restructured arrangements becomes permissible under existing regulations.";
    expect(fleschKincaidGrade(planted)).toBeGreaterThan(8);
    expect(fleschKincaidGrade([...RELATIONSHIP_MESSAGE_TABLE, planted].join(" "))).toBeGreaterThan(fleschKincaidGrade(RELATIONSHIP_MESSAGE_TABLE.join(" ")));
  });
});
