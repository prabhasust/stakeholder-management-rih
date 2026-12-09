// F-021 T015 (TS-32 part; FR-034, NFR-UX-09; data-model.md section 5, contracts/commitment-screens-ui.md UI-06). Written
// first: it fails until T016 builds the mapping and the messages.
// Every refusal reason of section 5 maps to exactly one F-006 problem kind (with its field) on the backend, and the
// screen turns that problem into exactly one UI-06 message that says what happened and what to do next. The screen sees
// only the problem's kind and field, so where several reasons share them (people, state, closureNote, a date) the door
// and what the screen sent tell them apart, as in F-023.
import { describe, expect, it } from "vitest";
import { COMMITMENT_REFUSALS, problemOfCommitmentRefusal, type CommitmentRefusal } from "../../services/bff/src/api/commitment-problems";
import {
  commitmentSaveMessage, commitmentSuccessWords, type CommitmentSaveSituation, type CommitmentWriteDoor,
} from "../../apps/web/src/features/commitments/commitment-messages";
import { tooLongWords } from "../../apps/web/src/features/commitments/commitment-messages";
import type { ProblemKind } from "../../apps/web/src/shared/records/problem-messages";

/** Section 5, one row per reason: the problem type and the field it names (a `*` field is named by the door). */
const SECTION_5: ReadonlyArray<{ reason: CommitmentRefusal; kind: ProblemKind; field?: string }> = [
  { reason: "owner_cannot_own", kind: "bad_request", field: "owner" },
  { reason: "record_not_found", kind: "bad_request", field: "people" },
  { reason: "wrong_side_role", kind: "bad_request", field: "people" },
  { reason: "retired_value", kind: "bad_request", field: "people" },
  { reason: "source_not_openable", kind: "bad_request", field: "sourceInteraction" },
  { reason: "never_deleted", kind: "not_allowed" },
  { reason: "already_removed", kind: "bad_request", field: "state" },
  { reason: "not_removed", kind: "bad_request", field: "state" },
  { reason: "closure_note_required", kind: "bad_request", field: "closureNote" },
  { reason: "cancel_reason_required", kind: "bad_request", field: "closureNote" },
  { reason: "commitment_removed", kind: "bad_request", field: "state" },
  { reason: "not_on_this_commitment", kind: "not_found" },
];
/** The reasons whose field is the one the request got wrong, so the door names it. */
const FIELD_NAMED_BY_DOOR: readonly CommitmentRefusal[] = ["name_not_allowed", "required", "not_on_list", "bad_date"];

describe("TS-32 every reason of data-model section 5 maps to one problem", () => {
  it("fr_034 the backend knows exactly the 16 reasons of section 5", () => {
    expect([...COMMITMENT_REFUSALS].sort()).toEqual([...SECTION_5.map((row) => row.reason), ...FIELD_NAMED_BY_DOOR].sort());
    expect(COMMITMENT_REFUSALS).toHaveLength(16);
  });

  it.each(SECTION_5)("fr_034 $reason is $kind $field", ({ reason, kind, field }) => {
    expect(problemOfCommitmentRefusal(reason)).toEqual(field === undefined ? { kind } : { kind, field });
  });

  it.each([["name_not_allowed", "consulted"], ["name_not_allowed", "informed"], ["required", "title"], ["not_on_list", "status"], ["bad_date", "dueDate"]] as const)(
    "fr_034 %s names the field the door gives (%s)", (reason, field) => {
      expect(problemOfCommitmentRefusal(reason, field)).toEqual({ kind: "bad_request", field });
    },
  );
});

interface Case {
  reason: CommitmentRefusal;
  door: CommitmentWriteDoor;
  kind: ProblemKind;
  field?: string;
  situation?: CommitmentSaveSituation;
  words: string;
}

// UI-06, M-01 to M-14 and M-21.
const CASES: readonly Case[] = [
  { reason: "required", door: "createCommitment", kind: "bad_request", field: "title", situation: { empty: true }, words: "Enter a title." },
  { reason: "required", door: "createCommitment", kind: "bad_request", field: "dueDate", situation: { empty: true }, words: "Enter a due date." },
  { reason: "not_on_list", door: "createCommitment", kind: "bad_request", field: "status", words: "Choose a status from the list." },
  { reason: "not_on_list", door: "createCommitment", kind: "bad_request", field: "madeBy", words: "Choose a made by from the list." },
  { reason: "owner_cannot_own", door: "changeCommitmentOwner", kind: "bad_request", field: "owner", words: "This person can't own this commitment. The owner must be able to open it and update commitments — an engager, an S&E lead or a data steward." },
  { reason: "name_not_allowed", door: "changeConsultedAndInformed", kind: "bad_request", field: "consulted", words: "One of the people in consulted can't be named. Only hub users who can open this commitment can be consulted or informed." },
  { reason: "name_not_allowed", door: "changeConsultedAndInformed", kind: "bad_request", field: "informed", words: "One of the people in informed can't be named. Only hub users who can open this commitment can be consulted or informed." },
  { reason: "closure_note_required", door: "changeCommitmentStatus", kind: "bad_request", field: "closureNote", situation: { toStatus: "done" }, words: "Add a closure note to say what was done." },
  { reason: "cancel_reason_required", door: "changeCommitmentStatus", kind: "bad_request", field: "closureNote", situation: { toStatus: "cancelled" }, words: "Add a reason for cancelling." },
  { reason: "commitment_removed", door: "updateCommitment", kind: "bad_request", field: "state", words: "This commitment was removed, so it can't be changed. Restore it first." },
  { reason: "commitment_removed", door: "changeCommitmentStatus", kind: "bad_request", field: "state", words: "This commitment was removed, so it can't be changed. Restore it first." },
  { reason: "not_on_this_commitment", door: "endCommitmentPersonLink", kind: "not_found", words: "We can't find that record. It may have been removed, or the address may be wrong." },
  { reason: "record_not_found", door: "addCommitmentPersonLink", kind: "bad_request", field: "people", words: "We can't find that record. Choose another." },
  { reason: "record_not_found", door: "createCommitment", kind: "bad_request", field: "people", words: "We can't find that record. Choose another." },
  { reason: "wrong_side_role", door: "addCommitmentPersonLink", kind: "bad_request", field: "people", situation: { wrongSide: "client" }, words: "That role doesn't fit this person. Choose a client role." },
  { reason: "wrong_side_role", door: "addCommitmentPersonLink", kind: "bad_request", field: "people", situation: { wrongSide: "stakeholder" }, words: "That role doesn't fit this person. Choose a stakeholder role." },
  { reason: "retired_value", door: "addCommitmentPersonLink", kind: "bad_request", field: "people", situation: { retiredRole: true }, words: "That role is no longer in use. Choose another." },
  { reason: "source_not_openable", door: "createCommitment", kind: "bad_request", field: "sourceInteraction", words: "That interaction can't be used as the source. Choose another or leave it empty." },
  { reason: "bad_date", door: "updateCommitment", kind: "bad_request", field: "dueDate", words: "Enter the due date as a date, for example 27 Nov 2026." },
  { reason: "already_removed", door: "removeCommitment", kind: "bad_request", field: "state", words: "This commitment has already changed. Reload the page." },
  { reason: "not_removed", door: "restoreCommitment", kind: "bad_request", field: "state", words: "This commitment has already changed. Reload the page." },
  { reason: "never_deleted", door: "deleteCommitment", kind: "not_allowed", words: "Commitments can't be deleted. An S&E lead can soft delete one, or a data steward can archive it." },
  // The shared problems, in F-013's words.
  { reason: "required", door: "updateCommitment", kind: "conflict", words: "Someone changed this first. Nothing was changed." },
];

describe("TS-32 the screen's message for each reason says what happened and what to do next", () => {
  it.each(CASES.map((one) => [`${one.reason} on ${one.door}${one.field ? ` (${one.field})` : ""}`, one] as const))("fr_034 %s", (_name, one) => {
    const message = commitmentSaveMessage({ kind: one.kind, field: one.field }, one.door, one.situation);
    expect(message.lines[0]).toBe(one.words);
  });

  it("fr_034 every reason of section 5 has at least one message case", () => {
    const covered = new Set(CASES.map((one) => one.reason));
    for (const reason of COMMITMENT_REFUSALS) expect(covered.has(reason), reason).toBe(true);
    expect(covered.size).toBeGreaterThan(0);
  });

  it("fr_034 a stale version and a gone link offer to reload", () => {
    expect(commitmentSaveMessage({ kind: "conflict" }, "updateCommitment").action).toBe("reload");
    expect(commitmentSaveMessage({ kind: "not_found" }, "endCommitmentPersonLink").action).toBe("reload");
  });

  it("nfr_ux_09 no message shows a code, a status number or an identifier", () => {
    for (const one of CASES) {
      const text = commitmentSaveMessage({ kind: one.kind, field: one.field }, one.door, one.situation).lines.join(" ");
      expect(text, one.reason).not.toMatch(/\b[A-Z]+_[A-Z_]+\b|\b[a-z]+_[a-z_]+\b|\b[45]\d\d\b|[0-9a-f]{8}-[0-9a-f]{4}/);
    }
  });

  it("fr_034 a reason with no words of its own gets F-013's save message, so the hub speaks alike", () => {
    expect(commitmentSaveMessage({ kind: "unavailable" }, "createCommitment").lines.join(" ")).toMatch(/Nothing was changed|try again/i);
  });
});

describe("UI-06 M-22 and M-23: too long, and what a change did", () => {
  it("fr_034 a text over its limit is said before anything is sent", () => {
    expect(tooLongWords("title", 200)).toBe("The title can be up to 200 characters. Shorten it.");
    expect(tooLongWords("description", 4000)).toBe("The description can be up to 4,000 characters. Shorten it.");
  });

  it("fr_034 closed, cancelled, reopened and moved each say so", () => {
    expect(commitmentSuccessWords({ outcome: "closed" })).toBe("Marked as Done.");
    expect(commitmentSuccessWords({ outcome: "cancelled" })).toBe("Cancelled.");
    expect(commitmentSuccessWords({ outcome: "reopened" })).toBe("Reopened.");
    expect(commitmentSuccessWords({ outcome: "moved", column: "in-progress" })).toBe("Moved to In progress.");
    expect(commitmentSuccessWords({ outcome: "moved", column: "done" })).toBe("Moved to Done.");
  });
});
