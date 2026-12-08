// An automatic reply and an email with no known stakeholder are marked, kept and left for the user to dismiss
// (TS-08; FR-005). The confirm refusal goes green at T045, the dismiss at T046.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { captureUserOn, firstOf } from "../support/capture-calls";
import { caseOf } from "../support/capture-pack-seeds";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

async function reviewOf(caseId: string) {
  const { userId, reference } = firstOf(caseId);
  const user = await captureUserOn(system, userId);
  return { user, review: await user.saveAndOpen(reference) };
}

const expectedMarks = (caseId: string) => (caseOf(caseId).users[0] as { marks?: string[] }).marks;

describe("TS-08 review marks", () => {
  it.each([["CAP-C05"], ["CAP-C06"], ["CAP-C02"]])("fr_005 %s carries the mark the answer key gives it", async (caseId) => {
    const { review } = await reviewOf(caseId);
    expect(review.status, review.text).toBe(200);
    expect(review.body.marks).toEqual(expectedMarks(caseId));
  });

  it("fr_005 an ordinary email from a known stakeholder carries no mark", async () => {
    const { review } = await reviewOf("CAP-C01");
    expect(review.body.marks).toEqual([]);
  });

  it("fr_005 CAP-C06 cannot be confirmed without a known person (green at T045)", async () => {
    // The colleagues on this email are matched once the hub's internal people are in the register.
    await system.runInternalPeopleSync();
    const { user, review } = await reviewOf("CAP-C06");
    const confirmed = await user.confirm(review);
    expect(confirmed.status, confirmed.text).toBe(400);
    expect(confirmed.body.field).toBe("confirm_rule_no_external");
  });

  it("fr_005 a marked item can be dismissed (green at T046)", async () => {
    const { user, review } = await reviewOf("CAP-C05");
    const dismissed = await user.post(`/items/${review.body.id}/dismiss`, undefined, { "idempotency-key": randomUUID(), "if-match": review.body.version });
    expect(dismissed.status, dismissed.text).toBe(200);
  });
});
