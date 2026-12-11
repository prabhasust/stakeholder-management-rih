// F-020 T027 (TS T-PRP-03, T-PRP-04, T-PRP-05; FR-002, FR-026, NFR-INT-03, NFR-SEC-A11): asking for a proposal twice never
// asks the assistant twice and never writes a second row set.
//   T-PRP-03 reopening, a retried request and a duplicate reply give the stored proposal; mock calls stay 1, rows unchanged
//   T-PRP-04 two calls at once on a held mock give one assistant call, one `shown` and one `preparing`
//   T-PRP-05 recovery of a request cut short (data-model 5.3): older than 60 s with rows -> stored, no call;
//            older than 60 s with no rows -> a new requestId and one call
// The no-user and service-identity refusals of T-PRP-06 are in tests/security/ai-capture-no-user.test.ts.
// Written before the door (T037, T085 to T087): it fails until the door is routed.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  aiUsers, captureCalls, expectedFor, itemOwnedBy, keyForms, logRowsOf, openAndRequest, openItem, prepareAiCapture, proposalStateOf,
  requestProposal, setProposalState, shownForms, startAiCaptureSystem, START_LIMIT, valuesOf,
} from "../helpers/ai-capture-door";
import type { StartedSystem } from "../helpers/started-system";
import { gate } from "../support/capture-matching";

let system: StartedSystem;
beforeAll(async () => { system = await startAiCaptureSystem(); }, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

const { U1, U2 } = aiUsers();
const SHOWCASE = "CAP-C37";
const ONE_MINUTE_AND_A_BIT = 61_000;
beforeEach(async () => { await prepareAiCapture(system, [U2]); }, 120_000);

describe("T-PRP-03 FR-002, NFR-INT-03 a second request gets the stored proposal", () => {
  it("fr_002 reopening the item and asking again returns the same proposal with one assistant call and the same rows", async () => {
    const itemId = itemOwnedBy(SHOWCASE, U1);
    const first = await openAndRequest(system, U1, itemId);
    expect(first.status, first.text).toBe(200);
    const rowIds = logRowsOf(system, itemId).map((row) => row.srih_aisuggestionid).sort();
    expect(rowIds.length, "the first request stored rows").toBeGreaterThan(0);

    const again = await openAndRequest(system, U1, itemId);
    expect(again.status, again.text).toBe(200);
    expect(again.body).toEqual(first.body);
    expect(captureCalls(system)).toHaveLength(1);
    expect(logRowsOf(system, itemId).map((row) => row.srih_aisuggestionid).sort()).toEqual(rowIds);
  });

  it("nfr_int_03 a retried request (same key and request id) gets the same reply, one call, one row set", async () => {
    const itemId = itemOwnedBy(SHOWCASE, U1);
    const token = await system.tokenFor(U1);
    await openItem(system, token, itemId);
    const options = { key: randomUUID(), requestId: randomUUID() };
    const first = await requestProposal(system, token, itemId, options);
    const retry = await requestProposal(system, token, itemId, options);
    expect(first.status, first.text).toBe(200);
    expect(retry.body).toEqual(first.body);
    expect(captureCalls(system)).toHaveLength(1);
    expect(logRowsOf(system, itemId)).toHaveLength(valuesOf(first).length);
  });

  it("t_flt_05 a duplicate reply (every activity twice) gives one proposal, one row set and one call", async () => {
    system.assistant.setFault("duplicate");
    const itemId = itemOwnedBy(SHOWCASE, U1);
    const reply = await openAndRequest(system, U1, itemId);
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body.proposalState).toBe("shown");
    expect(shownForms(reply)).toEqual(keyForms(expectedFor(SHOWCASE, U1)));
    expect(captureCalls(system)).toHaveLength(1);
    expect(logRowsOf(system, itemId)).toHaveLength(valuesOf(reply).length);
  });
});

describe("T-PRP-04 NFR-SEC-A11 two calls at once", () => {
  it("fr_002 the second caller gets `preparing` at once while the first is answered; one call, one row set", async () => {
    const itemId = itemOwnedBy(SHOWCASE, U1);
    const held = gate();
    system.assistant.mock.overrideCaptureReply(system.assistant.runId, { caseId: SHOWCASE, beforeReply: () => held.hold() });
    const token = await system.tokenFor(U1);
    await openItem(system, token, itemId);

    const first = requestProposal(system, token, itemId);
    // Without the door the first call is answered at once and never reaches the assistant: fail now, not after a time-out.
    const progress = await Promise.race([held.reached.then(() => "held at the assistant"), first.then((reply) => `answered ${reply.status}`)]);
    expect(progress, "the first call reaches the assistant and waits there").toBe("held at the assistant");
    const second = await requestProposal(system, token, itemId);
    expect(second.status, second.text).toBe(200);
    expect(second.body).toMatchObject({ proposalState: "preparing", values: [] });
    held.open();
    const firstReply = await first;

    expect(firstReply.body.proposalState).toBe("shown");
    expect(captureCalls(system)).toHaveLength(1);
    expect(logRowsOf(system, itemId)).toHaveLength(valuesOf(firstReply).length);
  }, 60_000);
});

describe("T-PRP-05 data-model 5.3 recovery of a request cut short", () => {
  const stale = () => new Date(Date.now() - ONE_MINUTE_AND_A_BIT).toISOString();

  it("fr_026 older than 60 s with its rows written: the item is marked stored, nothing is asked, the rows are returned", async () => {
    const itemId = itemOwnedBy(SHOWCASE, U1);
    const first = await openAndRequest(system, U1, itemId);
    expect(first.status, first.text).toBe(200);
    // The cut: the rows were stored, but the item still says `requested`.
    await setProposalState(system, U1, itemId, { state: "requested", requestId: first.body.requestId, requestedOn: stale() });
    const rowIds = logRowsOf(system, itemId).map((row) => row.srih_aisuggestionid).sort();

    const recovered = await openAndRequest(system, U1, itemId);
    expect(recovered.status, recovered.text).toBe(200);
    expect(recovered.body.proposalState).toBe("shown");
    expect(shownForms(recovered)).toEqual(keyForms(expectedFor(SHOWCASE, U1)));
    expect(captureCalls(system), "no new call").toHaveLength(1);
    expect(proposalStateOf(system, itemId)).toMatchObject({ state: "stored", requestId: first.body.requestId, notKnownNames: [] });
    expect(logRowsOf(system, itemId).map((row) => row.srih_aisuggestionid).sort()).toEqual(rowIds);
  });

  it("fr_026 older than 60 s with no rows: a new request identifier and one assistant call", async () => {
    const itemId = itemOwnedBy(SHOWCASE, U1);
    const lost = randomUUID();
    await setProposalState(system, U1, itemId, { state: "requested", requestId: lost, requestedOn: stale() });

    const reply = await openAndRequest(system, U1, itemId);
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body.proposalState).toBe("shown");
    expect(reply.body.requestId).not.toBe(lost);
    expect(captureCalls(system)).toHaveLength(1);
    expect(proposalStateOf(system, itemId)).toMatchObject({ state: "stored", requestId: reply.body.requestId });
  });
});
