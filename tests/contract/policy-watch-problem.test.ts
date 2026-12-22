// F-045 T015 (T-PROB-01; FR-007, FR-008, FR-010, US2-11; CR-F045-03): the shared Problem body gains five refusal reasons and three
// optional properties, sent only with type `refused`. Checked two ways: the contract's validator, and the body `sendProblem` writes.
import { EventEmitter } from "node:events";
import type { ServerResponse } from "node:http";
import { describe, expect, it } from "vitest";
import { validatePolicyWatchReply } from "../helpers/policy-watch-contract";
import { sendProblem } from "../../services/bff/src/api/problem";

const REASONS = ["already_decided", "not_suggested", "receipt_not_found", "receipt_other_consultation", "not_a_consultation"];
const REQUEST_ID = "7d1c2b0e-4f3a-4c59-9a8e-0b6f5d2a1c33";
const refused = { type: "urn:srih:problem:refused", title: "The change was not made.", status: 409, detail: "Nothing was changed.", requestId: REQUEST_ID };

/** The decide door's 409 is a Problem in the contract; the same schema serves every door. */
const problemsOf = (body: unknown) => validatePolicyWatchReply("decideSuggestion", 409, body);

describe("T-PROB-01 the contract's Problem (fr_007, fr_010)", () => {
  it.each(REASONS)("fr_007 a refused body with reason %s is accepted", (reason) => {
    expect(problemsOf({ ...refused, reason })).toEqual([]);
  });

  it("fr_007 already_decided may name who decided and how", () => {
    expect(problemsOf({ ...refused, reason: "already_decided", decidedByRole: "strategy-and-engagement-lead", decidedOutcome: "accepted" })).toEqual([]);
    expect(problemsOf({ ...refused, reason: "already_decided", decidedOutcome: "rejected" })).toEqual([]);
  });

  it("fr_010 receipt_other_consultation may name the other consultation's title", () => {
    expect(problemsOf({ ...refused, reason: "receipt_other_consultation", receiptConsultationTitle: "SIMULATED consultation on a network code" })).toEqual([]);
  });

  it.each([
    ["decidedByRole", "strategy-and-engagement-lead"], ["decidedOutcome", "accepted"], ["receiptConsultationTitle", "SIMULATED consultation"],
  ])("fr_007 %s with any type but refused is refused by the validator", (property, value) => {
    const other = { ...refused, type: "urn:srih:problem:conflict", [property]: value };
    expect(problemsOf(other)).not.toEqual([]);
  });

  it("fr_007 an outcome other than accepted or rejected, and an over-long title, are refused", () => {
    expect(problemsOf({ ...refused, reason: "already_decided", decidedOutcome: "pending" })).not.toEqual([]);
    expect(problemsOf({ ...refused, reason: "receipt_other_consultation", receiptConsultationTitle: "x".repeat(301) })).not.toEqual([]);
    expect(problemsOf({ ...refused, reason: "already_decided", decidedByRole: "x".repeat(101) })).not.toEqual([]);
  });

  it("fr_007 a reason the list does not hold, and any other undeclared property, are refused", () => {
    expect(problemsOf({ ...refused, reason: "made_up_reason" })).not.toEqual([]);
    expect(problemsOf({ ...refused, reason: "already_decided", decidedByName: "A. Person" })).not.toEqual([]);
  });
});

/** A response that keeps what is written to it, enough for `sendProblem`. */
function capture(): { response: ServerResponse; body: () => Record<string, unknown> } {
  let text = "";
  const emitter = new EventEmitter();
  const response = Object.assign(emitter, {
    statusCode: 0, setHeader: () => undefined, end: (chunk: string) => { text = chunk; },
  }) as unknown as ServerResponse;
  return { response, body: () => JSON.parse(text) as Record<string, unknown> };
}

describe("T-PROB-01 sendProblem (fr_007, fr_010)", () => {
  it("fr_007 sends the reason and the decided facts with a refused problem, and the body fits the contract", () => {
    const { response, body } = capture();
    sendProblem(response, "refused", REQUEST_ID, undefined, undefined, { reason: "already_decided", decidedByRole: "data-steward", decidedOutcome: "rejected" });
    expect(body()).toMatchObject({ reason: "already_decided", decidedByRole: "data-steward", decidedOutcome: "rejected" });
    expect(problemsOf(body())).toEqual([]);
  });

  it("fr_010 sends the other consultation's title with receipt_other_consultation", () => {
    const { response, body } = capture();
    sendProblem(response, "refused", REQUEST_ID, undefined, undefined, { reason: "receipt_other_consultation", receiptConsultationTitle: "SIMULATED consultation" });
    expect(body().receiptConsultationTitle).toBe("SIMULATED consultation");
    expect(problemsOf(body())).toEqual([]);
  });

  it("fr_007 sends none of the three with any other kind of problem, even when asked", () => {
    const { response, body } = capture();
    sendProblem(response, "conflict", REQUEST_ID, undefined, undefined, { decidedByRole: "data-steward", decidedOutcome: "accepted", receiptConsultationTitle: "t" });
    expect(Object.keys(body())).not.toEqual(expect.arrayContaining(["decidedByRole"]));
    expect(body()).not.toHaveProperty("decidedOutcome");
    expect(body()).not.toHaveProperty("receiptConsultationTitle");
  });
});
