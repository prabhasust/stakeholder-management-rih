// F-020 T060 (TS T-FLT-01 to T-FLT-05 at the door; FR-026, FR-024, IT-123, SIM-MCK-05, NFR-INT-03): the five fault modes of the
// assistant mock, seen through `requestCaptureProposal` as U1 on the showcase email CAP-C37. The connector's own answers to the same
// faults are in tests/integration/assistant-capture-faults.test.ts. Here the whole door is the thing under test:
//   down      200 `not_available`, no row, entry `ai_unavailable`, the next opening asks again
//   slow      the connector's attempt limit is 8,000 ms here, so 200 `not_available`, entry `timeout`, the review never blocked
//   throttled 200 `not_available`, entry `throttled`, and never a 429 from the door
//   bad_data  200 `not_available`, entry `bad_data`, no row, never a partial proposal
//   duplicate one proposal, one set of rows, one entry
// Each failure stores nothing on the item, so a later opening is a first request and the assistant is asked again.
// Written before T062: the door already maps each failure (T037, T086), so it may pass at once; the file records which.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  aiUsers, captureCalls, expectedFor, itemOwnedBy, keyForms, logRowsOf, openAndRequest, openItem, prepareAiCapture, proposalStateOf,
  queryEntriesOf, requestProposal, shownForms, startAiCaptureSystem, START_LIMIT, valuesOf,
} from "../helpers/ai-capture-door";
import { mockCalls } from "../helpers/assistant-ask";
import type { StartedSystem } from "../helpers/started-system";
import { captureUserOn, firstOf } from "../support/capture-calls";

let system: StartedSystem;
// A slow assistant must time out within the test: the connector's attempt limit is made short for this file (as T-FLT-02 says).
beforeAll(async () => { system = await startAiCaptureSystem({ assistantHarness: { connectorVariables: { CON11_ATTEMPT_TIMEOUT_MS: "8000" } } }); }, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

const { U1 } = aiUsers();
const CASE = "CAP-C37";
const FAULT_TIME_LIMIT = 120_000;
beforeEach(async () => { await prepareAiCapture(system); }, FAULT_TIME_LIMIT);

const outcomeOf = (itemId: string): string[] => queryEntriesOf(system, itemId).map((entry) => String(entry.srih_detail));
const callsMade = (): number => mockCalls(system).length;

/** What every failure has in common: nothing shown, nothing stored, one entry naming the outcome, and a later opening asks again. */
async function expectNotAvailable(fault: "down" | "slow" | "throttled" | "bad_data", outcome: string): Promise<void> {
  const itemId = itemOwnedBy(CASE, U1);
  system.assistant.setFault(fault);
  const reply = await openAndRequest(system, U1, itemId);
  expect(reply.status, reply.text).toBe(200);
  expect(reply.body).toMatchObject({ proposalState: "not_available", values: [], notKnownNames: [], requestId: null });
  expect(logRowsOf(system, itemId), "no row").toEqual([]);
  expect(proposalStateOf(system, itemId), "nothing stored on the item").toBeNull();
  expect(outcomeOf(itemId), "one entry").toEqual([`aiOutcome=${outcome}`]);

  // The failure left the item as a first request would find it, so the next opening asks again, and now succeeds.
  system.assistant.setFault("none");
  const callsBefore = callsMade();
  const next = await requestProposal(system, await system.tokenFor(U1), itemId);
  expect(next.status, next.text).toBe(200);
  expect(next.body.proposalState).toBe("shown");
  expect(callsMade() - callsBefore, "the assistant was asked again").toBeGreaterThan(0);
  expect(shownForms(next)).toEqual(keyForms(expectedFor(CASE, U1)));
}

describe("T-FLT-01 to T-FLT-04 FR-026 each failure is `not_available`, never a partial proposal", () => {
  it("t_flt_01 down (503): not_available, no row, entry ai_unavailable, the next opening asks again", async () => {
    await expectNotAvailable("down", "ai_unavailable");
  }, FAULT_TIME_LIMIT);

  it("t_flt_02 slow (10,000 ms, attempt limit 8,000 ms): not_available, entry timeout, the next opening asks again", async () => {
    await expectNotAvailable("slow", "timeout");
  }, FAULT_TIME_LIMIT);

  it("t_flt_03 throttled (429, Retry-After 30 s): not_available, entry throttled, and never a 429 from the door", async () => {
    await expectNotAvailable("throttled", "throttled");
  }, FAULT_TIME_LIMIT);

  it("t_flt_04 bad_data (a malformed stream): not_available, entry bad_data, no row", async () => {
    await expectNotAvailable("bad_data", "bad_data");
  }, FAULT_TIME_LIMIT);

  it("t_flt_04 a reply out of its limits is bad_data too, with nothing shown or stored", async () => {
    const itemId = itemOwnedBy(CASE, U1);
    // A summary text that is not a string is outside the reply schema: the whole reply is refused, not trimmed.
    system.assistant.mock.overrideCaptureReply(system.assistant.runId, { caseId: CASE, reply: { summary: { text: 42, spans: [] } } });
    const reply = await openAndRequest(system, U1, itemId);
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body.proposalState).toBe("not_available");
    expect(logRowsOf(system, itemId)).toEqual([]);
    expect(outcomeOf(itemId)).toEqual(["aiOutcome=bad_data"]);
  });
});

describe("T-FLT-02 NFR-PERF-02 the review is never blocked by a slow assistant", () => {
  it("fr_026 while the assistant is slow, the review of the same item opens at once", async () => {
    const itemId = itemOwnedBy(CASE, U1);
    const token = await system.tokenFor(U1);
    expect((await openItem(system, token, itemId)).status).toBe(200);
    system.assistant.setFault("slow");

    const pending = requestProposal(system, token, itemId);
    const begun = Date.now();
    const again = await openItem(system, token, itemId);
    expect(again.status, again.text).toBe(200);
    expect(Date.now() - begun, "the review did not wait for the assistant").toBeLessThan(4_000);
    expect((await pending).body.proposalState).toBe("not_available");
  }, FAULT_TIME_LIMIT);

  /**
   * Asks for the proposal while the assistant is slow, and waits until the hub has claimed the item for the request. The claim is a
   * write to the item, so the version the screen read at open is already one behind: Confirm and Discard still send that version.
   */
  async function claimedWhileSlow(userId: string, itemId: string) {
    const owner = await captureUserOn(system, userId);
    const review = await owner.open(itemId);
    system.assistant.setFault("slow");
    const pending = requestProposal(system, owner.token, itemId);
    const deadline = Date.now() + 5_000;
    while (proposalStateOf(system, itemId)?.state !== "requested" && Date.now() < deadline) await new Promise((resolve) => setTimeout(resolve, 50));
    expect(proposalStateOf(system, itemId)?.state, "the item is claimed for the request").toBe("requested");
    return { owner, review, pending };
  }

  it("fr_008 Discard with the version read at open is accepted while the proposal is being asked for, and the late reply is thrown away", async () => {
    const itemId = itemOwnedBy(CASE, U1);
    const { owner, review, pending } = await claimedWhileSlow(U1, itemId);
    const dismissed = await owner.dismiss(review.body.id, review.body.version);
    expect(dismissed.status, dismissed.text).toBeLessThan(300);
    expect((await pending).body.proposalState).toBe("closed");
    expect(logRowsOf(system, itemId), "nothing was stored for a closed item").toEqual([]);
  }, FAULT_TIME_LIMIT);

  it("fr_008 Confirm with the version read at open is accepted while the proposal is being asked for, as F-018 confirms it", async () => {
    // F-018's own case, confirmed as its own tests do (a colleague of the user's organisation is needed, so the directory is read).
    await system.runInternalPeopleSync();
    const { userId, reference } = firstOf("CAP-C01");
    const owner = await captureUserOn(system, userId);
    const saved = await owner.save(reference);
    const itemId = String(saved.body.itemId);
    const claimed = await claimedWhileSlow(userId, itemId);
    const confirmed = await claimed.owner.confirm(claimed.review);
    expect(confirmed.status, confirmed.text).toBe(201);
    expect((await claimed.pending).body.proposalState).toBe("closed");
  }, FAULT_TIME_LIMIT);

  it("fr_008 a version that is older than the claim's is still refused as changed (F-018's rule is kept)", async () => {
    const itemId = itemOwnedBy(CASE, U1);
    const { owner, review, pending } = await claimedWhileSlow(U1, itemId);
    try {
      const refused = await owner.dismiss(review.body.id, "not-the-version-of-this-item");
      expect(refused.status, refused.text).toBe(412);
    } finally {
      await pending; // the slow request must end before the next test uses the assistant
    }
  }, FAULT_TIME_LIMIT);
});

describe("T-FLT-05 SIM-MCK-05 a duplicated reply", () => {
  it("fr_026 duplicate: one proposal, one set of rows, one entry", async () => {
    const itemId = itemOwnedBy(CASE, U1);
    system.assistant.setFault("duplicate");
    const reply = await openAndRequest(system, U1, itemId);
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body.proposalState).toBe("shown");
    expect(shownForms(reply)).toEqual(keyForms(expectedFor(CASE, U1)));
    expect(logRowsOf(system, itemId), "one row for each value shown").toHaveLength(valuesOf(reply).length);
    expect(outcomeOf(itemId)).toEqual(["aiOutcome=proposed"]);
    expect(captureCalls(system), "asked once").toHaveLength(1);
  });
  // Two proposal events with different values are bad_data at the connector (tests/integration/assistant-capture-faults.test.ts):
  // the mock sends one event only, so the door sees that case as the bad_data test above.
});
