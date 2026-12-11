// F-020 T026 (TS T-PRP-01, T-PRP-02, T-START-01 door part; FR-001, FR-002, FR-006, BI-01, BRU-06, FS-AIC-01, FS-ROL-03,
// SYN-MSY-05): the first opening of a capture item asks the assistant once and shows its proposal. Through the started
// system, as a seeded user, against the assistant mock; expected values are the answer key's `expectedProposal`.
//   T-PRP-01 U2 opens each of the five items of the inbox at T and gets the key's proposal, one mock call per item
//   T-PRP-02 the showcase email CAP-C37 as U1: summary, topics, two roles for the official, a hard and a soft draft
//   (same email, two engagers: two proposals and two row sets)
//   T-START-01 `startSystem()` serves `requestCaptureProposal`: not route-missing, not 501, listed as served
// Written before the door (T037, T085 to T087): it fails until the door is routed.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { SERVED_CONTRACTS } from "../../scripts/local-system/served-contracts";
import {
  AI_BFF_CONTRACT, OTHER_ENGAGER, aiUsers, captureCalls, copyItemTo, expectedFor, itemOwnedBy, keyCase, keyCasesStartingWith, keyForms,
  logRowsOf, openAndRequest, openItem, proposalStateOf, requestProposal, shownForms, startAiCaptureSystem, START_LIMIT,
  prepareAiCapture, valuesOf, valuesOfField, viewProblems,
} from "../helpers/ai-capture-door";
import { callBackend } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { isRouteMissing } from "../support/capture-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startAiCaptureSystem(); }, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

const { U1, U2 } = aiUsers();
beforeEach(async () => { await prepareAiCapture(system, [U2]); }, 120_000);

describe("T-PRP-01 FR-001, FR-006 the S&E lead's inbox at T: each item gets the key's proposal from one assistant call", () => {
  it("fr_001 every item of CAP-C35 (3 meetings, 2 emails) is shown the key's values for U2, with one mock call each", async () => {
    const inbox = keyCasesStartingWith("CAP-C35");
    expect(inbox.length, "inbox items run").toBe(5);
    let calls = captureCalls(system).length;
    for (const entry of inbox) {
      const itemId = itemOwnedBy(entry.caseId, U2);
      const expected = expectedFor(entry.caseId, U2);
      const reply = await openAndRequest(system, U2, itemId);
      expect(reply.status, `${entry.caseId} ${reply.text}`).toBe(200);
      expect(reply.body.proposalState, entry.caseId).toBe("shown");
      expect(viewProblems(reply.body), entry.caseId).toEqual([]);
      expect(shownForms(reply), entry.caseId).toEqual(keyForms(expected));
      for (const shown of valuesOf(reply)) expect([shown.valueState, shown.aiSuggested], `${entry.caseId} ${shown.field}`).toEqual(["ai_suggested", true]);
      expect(captureCalls(system).length - calls, `${entry.caseId} assistant calls`).toBe(1);
      calls = captureCalls(system).length;
    }
  }, 120_000);

  it("fr_006 the proposal is held as log rows: one per shown value, and the item says it is stored", async () => {
    const itemId = itemOwnedBy("CAP-C35-4", U2);
    const reply = await openAndRequest(system, U2, itemId);
    expect(reply.status, reply.text).toBe(200);
    expect(logRowsOf(system, itemId)).toHaveLength(valuesOf(reply).length);
    expect(proposalStateOf(system, itemId)).toMatchObject({ state: "stored", requestId: reply.body.requestId, rowCount: valuesOf(reply).length });
  });
});

describe("T-PRP-02 BI-01, BRU-06 the showcase email CAP-C37 as U1", () => {
  it("fr_001 shows the summary, topics, the official's two roles and one hard and one soft draft, each AI suggested", async () => {
    const itemId = itemOwnedBy("CAP-C37", U1);
    const truth = keyCase("CAP-C37").groundTruth;
    const reply = await openAndRequest(system, U1, itemId);
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body.proposalState).toBe("shown");
    expect(shownForms(reply)).toEqual(keyForms(expectedFor("CAP-C37", U1)));

    const summary = valuesOfField(reply, "summary");
    expect(summary).toHaveLength(1);
    expect((summary[0].value.spans as unknown[]).length, "the summary cites the original").toBeGreaterThan(0);
    expect(valuesOfField(reply, "topics").map((shown) => shown.value.topicId).sort()).toEqual([...truth.topics].sort());
    const [official] = [...new Set(truth.rolePerPerson.map((role) => role.personId))];
    expect(valuesOfField(reply, "roles").map((shown) => [shown.value.personId, shown.value.roleId]).sort())
      .toEqual(truth.rolePerPerson.map((role) => [official, role.roleId]).sort());
    const drafts = valuesOfField(reply, "deadlines").map((shown) => shown.value);
    expect(drafts.filter((draft) => draft.dueDate !== null), "one hard commitment, with a date").toHaveLength(1);
    expect(drafts.filter((draft) => draft.dueDate === null), "one soft commitment, with no date").toHaveLength(1);
    for (const draft of drafts) expect(draft.status).toBe("open");
    for (const shown of valuesOf(reply)) expect(shown.aiSuggested, shown.field).toBe(true);
  });

  it("fr_002 the same email saved by two engagers gets two proposals and two row sets", async () => {
    const itemOfFirst = itemOwnedBy("CAP-C37", U1);
    const itemOfSecond = await copyItemTo(system, "CAP-C37", U1, OTHER_ENGAGER);
    const first = await openAndRequest(system, U1, itemOfFirst);
    const secondReply = await openAndRequest(system, OTHER_ENGAGER, itemOfSecond);

    expect([first.body.proposalState, secondReply.body.proposalState]).toEqual(["shown", "shown"]);
    expect(first.body.requestId).not.toBe(secondReply.body.requestId);
    expect(captureCalls(system), "one assistant call each").toHaveLength(2);
    const firstRows = logRowsOf(system, itemOfFirst);
    const secondRows = logRowsOf(system, itemOfSecond);
    expect(firstRows).toHaveLength(valuesOf(first).length);
    expect(secondRows).toHaveLength(valuesOf(secondReply).length);
    const ids = new Set([...firstRows, ...secondRows].map((row) => row.srih_aisuggestionid));
    expect(ids.size, "no row is shared").toBe(firstRows.length + secondRows.length);
  });
});

describe("T-START-01 FR-001 the started system serves requestCaptureProposal", () => {
  it("p10 the route exists: a made-up item is answered 404 with a problem body, not route-missing and not 501", async () => {
    const reply = await requestProposal(system, await system.tokenFor(U1), "5eed0020-0000-4000-8000-000000000001");
    expect(isRouteMissing(reply), `answered ${reply.status} with no body`).toBe(false);
    expect(reply.status).toBe(404);
    expect(reply.status).not.toBe(501);
    expect(reply.body?.type).toBe("urn:srih:problem:not_found");
  });

  it("p10 a call with no bearer is refused 401 by the route itself", async () => {
    const reply = await requestProposal(system, undefined, itemOwnedBy("CAP-C37", U1));
    expect(reply.status).toBe(401);
    expect(reply.body?.type).toBe("urn:srih:problem:not_signed_in");
  });

  it("p10 the AI capture contract is listed as served, so the door inventory and `npm run probe` walk it", () => {
    expect(SERVED_CONTRACTS.map((contract) => contract.path)).toContain(AI_BFF_CONTRACT);
  });

  it("p10 the door is reached by opening the item first and is not part of opening it: openCaptureItem still answers alone", async () => {
    const opened = await openItem(system, await system.tokenFor(U1), itemOwnedBy("CAP-C37", U1));
    expect(opened.status).toBe(200);
    expect(captureCalls(system), "opening asks the assistant nothing").toHaveLength(0);
    const unrouted = await callBackend(system, await system.tokenFor(U1), "GET", `/api/v1/capture/items/${itemOwnedBy("CAP-C37", U1)}/proposal`);
    expect(isRouteMissing(unrouted) || unrouted.status === 405, "the door takes POST only").toBe(true);
  });
});
