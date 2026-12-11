// F-020 T084 (TS T-CHK-01 mover part; FR-005, FS-ACC-03, FS-ACC-09, data-model section 6): a user who loses access to a record
// after a proposal was stored.
//   - the proposal names a person and an organisation the user may open, and is stored
//   - the user's access then narrows; at the next view the person and the organisation are not shown, and the reply is the
//     one a made-up id would have given (no hint that the record exists)
//   - a confirm that still sends an outcome for a value no longer shown is refused (`ai_value_unknown`) and nothing is saved
//   - at dismissal every row is recorded `rejected`
// The mover is U2 on CAP-C35-4, not the CAP-C38 pair: U1 and U3 each hold one scope, so narrowing it would take away their
// own item (404). U2 holds both scopes, so after the change the item still opens and only the network records are hidden.
// Written before the checks (T034): it fails until the proposal door exists; the refused confirm goes green at T044 and the
// `rejected` at close at T047.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import {
  aiUsers, expectedFor, itemOwnedBy, itemRow, keyForms, logRowsOf, openAndRequest, prepareAiCapture, proposalStateOf, requestProposal, scriptReply,
  shownForms, startAiCaptureSystem, START_LIMIT, valuesOf, withIdReplaced, withoutCallIds, type ShownValue,
} from "../helpers/ai-capture-door";
import { callBackend } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { confirmBodyOf, captureUserOn } from "../support/capture-calls";
import { rowsOf, scopeOf } from "../support/register-pack";

let system: StartedSystem;
beforeAll(async () => { system = await startAiCaptureSystem(); }, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

const { U2 } = aiUsers();
const CASE = "CAP-C35-4";
beforeEach(async () => { await prepareAiCapture(system, [U2]); }, 120_000);

/** The ids of the key's people and organisations whose seed row is in the network scope: what U2 loses with retail-facing only. */
function hiddenIds(): string[] {
  const network = new Set([
    ...rowsOf("contacts").filter((row) => scopeOf(row) === "network").map((row) => String(row.contactid)),
    ...rowsOf("accounts").filter((row) => scopeOf(row) === "network").map((row) => String(row.accountid)),
  ]);
  return expectedFor(CASE, U2).expectedProposal.flatMap((row) => (row.field === "roles" ? [JSON.parse(row.value).person as string] : [row.value])).filter((id) => network.has(id));
}
const mentions = (value: ShownValue, ids: string[]): boolean => ids.some((id) => JSON.stringify(value.value).includes(id));
const narrowU2 = (): void => system.records.changeUserAccess(U2, { scopes: ["retail-facing"] });

describe("T084 FS-ACC-09 a user who loses access to a record after the proposal was stored", () => {
  it("fs_acc_09 the key gives U2 at least one network person or organisation to lose", () => {
    expect(hiddenIds().length).toBeGreaterThan(0);
  });

  it("fs_acc_09 the next view drops what U2 may no longer open and keeps the rest of the key's values", async () => {
    const itemId = itemOwnedBy(CASE, U2);
    const first = await openAndRequest(system, U2, itemId);
    expect(first.status, first.text).toBe(200);
    expect(shownForms(first)).toEqual(keyForms(expectedFor(CASE, U2)));
    const lost = hiddenIds();

    narrowU2();
    const next = await requestProposal(system, await system.tokenFor(U2), itemId);
    expect(next.status, next.text).toBe(200);
    for (const id of lost) expect(next.text, id).not.toContain(id);
    expect(valuesOf(next).map((shown) => shown.valueId)).toEqual(valuesOf(first).filter((shown) => !mentions(shown, lost)).map((shown) => shown.valueId));
  });

  it("fs_acc_09 the reply is the one a made-up id would have given: no hint that the record exists", async () => {
    const itemId = itemOwnedBy(CASE, U2);
    const lost = hiddenIds();
    expect((await openAndRequest(system, U2, itemId)).status).toBe(200);
    narrowU2();
    const asHidden = await requestProposal(system, await system.tokenFor(U2), itemId);
    expect(asHidden.status, asHidden.text).toBe(200);

    await prepareAiCapture(system, [U2]);
    const madeUp = Object.fromEntries(lost.map((id) => [id, randomUUID()]));
    scriptReply(system, CASE, (reply) => lost.reduce((changed, id) => withIdReplaced(changed, id, madeUp[id]), reply));
    narrowU2();
    const asMadeUp = await openAndRequest(system, U2, itemId);
    expect(asMadeUp.status, asMadeUp.text).toBe(200);
    expect(withoutCallIds(asMadeUp.body)).toEqual(withoutCallIds(asHidden.body));
  });

  it("fs_acc_09 a confirm that still sends an outcome for a value no longer shown is refused `ai_value_unknown`, and nothing is saved", async () => {
    const itemId = itemOwnedBy(CASE, U2);
    const first = await openAndRequest(system, U2, itemId);
    expect(first.status, first.text).toBe(200);
    const lost = hiddenIds();
    const staleOutcomes = valuesOf(first).map((shown) => ({ valueId: shown.valueId, valueState: "rejected" }));
    expect(valuesOf(first).some((shown) => mentions(shown, lost)), "a value to lose was shown").toBe(true);

    narrowU2();
    const owner = await captureUserOn(system, U2);
    expect((await requestProposal(system, owner.token, itemId)).status).toBe(200);
    const review = await owner.open(itemId);
    expect(review.status, review.text).toBe(200);
    const before = JSON.stringify(itemRow(system, itemId));
    const refused = await owner.confirmWith(review.body.id, review.body.version, { ...confirmBodyOf(review), ai: { requestId: first.body.requestId, outcomes: staleOutcomes } });
    expect(refused.status, refused.text).toBe(400);
    expect(refused.body).toMatchObject({ field: "ai", detail: "An AI suggestion on this page is no longer available. Open the item again." });
    expect(JSON.stringify(itemRow(system, itemId)), "the item is as it was").toBe(before);
    expect(system.records.readRows("srih_interactions").filter((row) => String(row.srih_subject ?? "") === String(review.body.title)), "no interaction was made").toHaveLength(0);
    expect(logRowsOf(system, itemId).every((row) => row.srih_action === undefined || row.srih_action === null), "no outcome was written").toBe(true);
    expect(proposalStateOf(system, itemId)).toMatchObject({ state: "stored" });
  });

  it("fs_acc_09 at dismissal every row, the ones for the lost record too, is recorded `rejected`", async () => {
    const itemId = itemOwnedBy(CASE, U2);
    expect((await openAndRequest(system, U2, itemId)).status).toBe(200);
    const count = logRowsOf(system, itemId).length;
    narrowU2();
    const owner = await captureUserOn(system, U2);
    const review = await owner.open(itemId);
    const dismissed = await owner.dismiss(review.body.id, review.body.version);
    expect(dismissed.status, dismissed.text).toBe(200);
    const rows = logRowsOf(system, itemId);
    expect(rows, "the log is never emptied").toHaveLength(count);
    for (const row of rows) expect(row.srih_action, String(row.srih_field)).toBe("rejected");
  });
});

// A made-up id is the control for the hidden-record reply above; this guards the helper used to ask for it.
describe("T084 the control: a made-up item id gives the problem a hidden item gives", () => {
  it("fs_acc_09 404 for an item that does not exist, with a problem body", async () => {
    const reply = await callBackend(system, await system.tokenFor(U2), "POST", `/api/v1/capture/items/${randomUUID()}/proposal`, { headers: { "idempotency-key": randomUUID() } });
    expect(reply.status, reply.text).toBe(404);
    expect(reply.body).toHaveProperty("type");
  });
});
