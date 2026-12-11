// F-020 T046 (TS T-LOG-04, T-DIS-01; FR-014, FR-016, FS-AIC-03, FS-AIG-04, IT-11, DC-08; Story 2 sc. 7): dismissing an item that
// holds a proposal. Every log row is closed `rejected`, keeping user, time and the capture item reference, with `suggestedValue`
// and `sources` emptied (Q5). The dismissed item holds F-018's minimum only and its `aiProposal` is null. The log is never
// emptied. A dismiss that is sent again changes nothing more.
// Written before the code (T047): it fails until dismiss closes the rows and empties `aiProposal`.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  OTHER_ENGAGER, aiUsers, copyItemTo, itemOwnedBy, itemRow, logRowsOf, logWriterOf, openAndRequest, prepareAiCapture, proposalStateOf, requestProposal,
  startAiCaptureSystem, START_LIMIT, valuesOf,
} from "../helpers/ai-capture-door";
import type { StartedSystem } from "../helpers/started-system";
import { captureUserOn, keptValuesOf } from "../support/capture-calls";
import { randomUUID } from "node:crypto";

let system: StartedSystem;
beforeAll(async () => { system = await startAiCaptureSystem(); }, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

const { U1 } = aiUsers();
const CASE = "CAP-C37";
beforeEach(async () => { await prepareAiCapture(system); }, 120_000);

/** Opens the item with its proposal shown and dismisses it as its owner. */
async function dismissWithProposal(key?: string) {
  const itemId = itemOwnedBy(CASE, U1);
  const proposal = await openAndRequest(system, U1, itemId);
  expect(proposal.status, proposal.text).toBe(200);
  const rowsBefore = logRowsOf(system, itemId).map((row) => ({ id: row.srih_aisuggestionid, user: row._srih_user_value, time: row.srih_time }));
  expect(rowsBefore.length, "the proposal is held as rows").toBe(valuesOf(proposal).length);
  const owner = await captureUserOn(system, U1);
  const review = await owner.open(itemId);
  const dismissed = await owner.dismiss(review.body.id, review.body.version, key);
  return { itemId, rowsBefore, owner, review, dismissed };
}

describe("T-LOG-04 FR-016 IT-11 every row is closed `rejected` at dismissal", () => {
  it("fr_016 each row is `rejected`, emptied of value and sources, and keeps user, time and its capture item", async () => {
    const { itemId, rowsBefore, dismissed } = await dismissWithProposal();
    expect(dismissed.status, dismissed.text).toBe(200);
    const rows = logRowsOf(system, itemId);
    expect(rows, "the log is never emptied").toHaveLength(rowsBefore.length);
    for (const row of rows) {
      const before = rowsBefore.find((entry) => entry.id === row.srih_aisuggestionid)!;
      expect(row.srih_action, String(row.srih_field)).toBe("rejected");
      expect(row.srih_suggestedvalue ?? "", `${String(row.srih_field)} value`).toBe("");
      expect(row.srih_sources ?? "", `${String(row.srih_field)} sources`).toBe("");
      expect(row.srih_targetrecord).toBe(`capture-item:${itemId}`);
      expect([row._srih_user_value, row.srih_time]).toEqual([before.user, before.time]);
    }
  });

  it("fr_016 a dismiss sent again with the same key answers as before and changes no row", async () => {
    const key = randomUUID();
    const { itemId, owner, review, dismissed } = await dismissWithProposal(key);
    expect(dismissed.status, dismissed.text).toBe(200);
    const before = JSON.stringify(logRowsOf(system, itemId));
    const again = await owner.dismiss(review.body.id, review.body.version, key);
    expect(again.status, again.text).toBe(200);
    expect(JSON.stringify(logRowsOf(system, itemId))).toBe(before);
  });
});

describe("T-LOG-04 FR-016 the dismissal set of one row and of an item with no rows", () => {
  it("fr_016 an item with one row closes it with one write", async () => {
    const itemId = await copyItemTo(system, CASE, U1, OTHER_ENGAGER);
    const { connector, context } = logWriterOf(system);
    const rowId = randomUUID();
    const created = await connector.createAiSuggestionRows(context, [{
      id: rowId, targetRecord: `capture-item:${itemId}`, field: "summary", suggestedValue: "Synthetic summary",
      sources: JSON.stringify({ requestId: randomUUID(), source: "email", spans: [] }), time: new Date().toISOString(), user: OTHER_ENGAGER,
    }]);
    expect(created.status).toBe("success");
    const owner = await captureUserOn(system, OTHER_ENGAGER);
    const review = await owner.open(itemId);
    const dismissed = await owner.dismiss(review.body.id, review.body.version);
    expect(dismissed.status, dismissed.text).toBe(200);
    expect(logRowsOf(system, itemId)).toMatchObject([{ srih_action: "rejected", srih_suggestedvalue: "", srih_sources: "" }]);
  });

  it("fr_014 an item that never had a proposal is dismissed as before, and the writer is not asked", async () => {
    const itemId = itemOwnedBy("CAP-C35-4", aiUsers().U2);
    const owner = await captureUserOn(system, aiUsers().U2);
    const review = await owner.open(itemId);
    const dismissed = await owner.dismiss(review.body.id, review.body.version);
    expect(dismissed.status, dismissed.text).toBe(200);
    expect(logRowsOf(system, itemId)).toHaveLength(0);
    expect(itemRow(system, itemId).srih_status).toBe("dismissed");
  });
});

describe("T-DIS-01 FR-014 the dismissed item holds F-018's minimum only", () => {
  it("fr_014 status, source type, source reference, user, time, scope and level remain; the proposal and every value are gone", async () => {
    const itemId = itemOwnedBy(CASE, U1);
    const seeded = itemRow(system, itemId);
    const { dismissed } = await dismissWithProposal();
    expect(dismissed.status, dismissed.text).toBe(200);
    const item = itemRow(system, itemId);
    expect(item.srih_status).toBe("dismissed");
    expect([item.srih_sourcetype, item.srih_sourcereference, item._srih_user_value, item.srih_scope, item.srih_sensitivity])
      .toEqual([seeded.srih_sourcetype, seeded.srih_sourcereference, seeded._srih_user_value, seeded.srih_scope, seeded.srih_sensitivity]);
    expect(item.createdon, "the time of the item is kept").toBe(seeded.createdon);
    expect(keptValuesOf(item), "no value is kept").toEqual([]);
    expect(item.srih_aiproposal ?? null, "aiProposal is null").toBeNull();
    expect(proposalStateOf(system, itemId)).toBeNull();
  });

  it("fr_014 asking for the proposal of a dismissed item shows `closed` and no value", async () => {
    const { itemId } = await dismissWithProposal();
    const reply = await requestProposal(system, await system.tokenFor(U1), itemId);
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body.proposalState).toBe("closed");
    expect(reply.body.values).toEqual([]);
  });
});
