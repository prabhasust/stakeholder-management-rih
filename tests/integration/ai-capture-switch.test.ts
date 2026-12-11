// F-020 T059 (TS T-OFF-01, T-OFF-03, T-OFF-04; FR-024, FR-025, FS-AIG-01, FS-AIG-06, IT-75, NFR-AVL-10; Story 6 sc. 1 and 2): the AI
// switch and the field modes, as U1 on the showcase email CAP-C37.
//   T-OFF-01 AI switched off: 200 `switched_off`, the assistant mock logs no request, and open, confirm and dismiss work as F-018 built them
//   T-OFF-03 Topics Off: `topics` is not asked for and no topic is shown; a topic stored before it was switched off is not shown and is
//            recorded `rejected` when the item is closed
//   T-OFF-04 the switch and the modes are read on every request and every view: a change between two calls changes the second reply,
//            with no restart
// Written before T062: the request step already reads both on every call (T037) and the view re-checks them (T034, T086), so parts
// pass at once; the file records which.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  aiUsers, captureCalls, itemOwnedBy, logRowsOf, openAndRequest, openItem, prepareAiCapture, requestProposal, sentRequests, setAiSwitch,
  setFieldMode, startAiCaptureSystem, START_LIMIT, valuesOf, valuesOfField,
} from "../helpers/ai-capture-door";
import type { StartedSystem } from "../helpers/started-system";
import { captureUserOn, firstOf, storedItemsOf } from "../support/capture-calls";

let system: StartedSystem;
beforeAll(async () => { system = await startAiCaptureSystem(); }, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

const { U1 } = aiUsers();
const CASE = "CAP-C37";
beforeEach(async () => { await prepareAiCapture(system); }, 120_000);

/** The second call of the screen for an item U1 already opened: the same door, asked again. */
async function askAgain(itemId: string) {
  return requestProposal(system, await system.tokenFor(U1), itemId);
}

describe("T-OFF-01 FS-AIG-01, IT-75 the AI switch is Off", () => {
  it("fr_025 the door answers switched_off, with no value, and the assistant mock logs no request", async () => {
    expect((await setAiSwitch(system, false)).status).toBe(200);
    const reply = await openAndRequest(system, U1, itemOwnedBy(CASE, U1));
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body).toMatchObject({ proposalState: "switched_off", values: [], notKnownNames: [] });
    expect(captureCalls(system), "no call reached the assistant").toHaveLength(0);
    expect(sentRequests(system)).toEqual([]);
  });

  it("fr_025 F-018's open, confirm and dismiss work as they did, with the switch Off", async () => {
    expect((await setAiSwitch(system, false)).status).toBe(200);
    // F-018's own case, confirmed as its own tests do (a colleague of the user's organisation is needed, so the directory is read).
    await system.runInternalPeopleSync();
    const { userId, reference } = firstOf("CAP-C01");
    const f018User = await captureUserOn(system, userId);
    const review = await f018User.saveAndOpen(reference);
    expect(review.status, review.text).toBe(200);
    expect((await requestProposal(system, f018User.token, String(review.body.id))).body.proposalState).toBe("switched_off");
    const confirmed = await f018User.confirm(review);
    expect(confirmed.status, confirmed.text).toBe(201);

    const owner = await captureUserOn(system, U1);
    const confirmedItem = itemOwnedBy(CASE, U1);
    const another = storedItemsOf(system, U1).find((row) => row.srih_status === "new" && String(row.srih_captureitemid) !== confirmedItem);
    expect(another, "U1 holds a second item that is still new").toBeDefined();
    const opened = await owner.open(String(another!.srih_captureitemid));
    expect(opened.status, opened.text).toBe(200);
    const dismissed = await owner.dismiss(opened.body.id, opened.body.version);
    expect(dismissed.status, dismissed.text).toBeLessThan(300);
    expect(captureCalls(system), "still no call reached the assistant").toHaveLength(0);
  });
});

describe("T-OFF-03 FR-025, FS-AIG-06 a field that is Off", () => {
  it("fr_025 with Topics Off before the request, topics are not asked for and none is shown", async () => {
    expect((await setFieldMode(system, "topics", "off")).status).toBe(200);
    const reply = await openAndRequest(system, U1, itemOwnedBy(CASE, U1));
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body.proposalState).toBe("shown");
    expect(sentRequests(system)[0].requestedFields).not.toContain("topics");
    expect(sentRequests(system)[0].requestedFields).toContain("summary");
    expect(valuesOfField(reply, "topics")).toEqual([]);
    expect(valuesOfField(reply, "summary").length, "the other fields are still shown").toBeGreaterThan(0);
  });

  it("fr_025 a topic stored before Topics was switched Off is not shown at the next view, and is recorded rejected at close", async () => {
    const itemId = itemOwnedBy(CASE, U1);
    const first = await openAndRequest(system, U1, itemId);
    const topicRows = logRowsOf(system, itemId).filter((row) => row.srih_field === "topics");
    expect(valuesOfField(first, "topics").length, "the key gives U1 a topic").toBeGreaterThan(0);
    expect(topicRows.length).toBe(valuesOfField(first, "topics").length);

    expect((await setFieldMode(system, "topics", "off")).status).toBe(200);
    const next = await askAgain(itemId);
    expect(next.status, next.text).toBe(200);
    expect(valuesOfField(next, "topics"), "not shown").toEqual([]);
    expect(valuesOf(next).length, "the rest is shown").toBe(valuesOf(first).length - topicRows.length);

    const owner = await captureUserOn(system, U1);
    const review = await owner.open(itemId);
    const dismissed = await owner.dismiss(review.body.id, review.body.version);
    expect(dismissed.status, dismissed.text).toBeLessThan(300);
    const closed = logRowsOf(system, itemId).filter((row) => row.srih_field === "topics");
    expect(closed.map((row) => row.srih_action), "each topic row has an outcome").toEqual(topicRows.map(() => "rejected"));
  });

  it("fr_025 with every field Off the door answers switched_off, as with the switch Off", async () => {
    for (const column of ["summary", "sentiment", "topics", "people", "organisations", "roles", "deadlines"]) {
      expect((await setFieldMode(system, column, "off")).status, column).toBe(200);
    }
    const reply = await openAndRequest(system, U1, itemOwnedBy(CASE, U1));
    expect(reply.body.proposalState).toBe("switched_off");
    expect(captureCalls(system)).toHaveLength(0);
  });
});

describe("T-OFF-04 FR-024, NFR-AVL-10 the switch and the modes are read every time", () => {
  it("fr_024 switching AI off, then on, between two views changes the second reply each time, with no restart", async () => {
    const itemId = itemOwnedBy(CASE, U1);
    const first = await openAndRequest(system, U1, itemId);
    expect(first.body.proposalState).toBe("shown");

    expect((await setAiSwitch(system, false)).status).toBe(200);
    const off = await askAgain(itemId);
    expect(off.body).toMatchObject({ proposalState: "switched_off", values: [] });

    expect((await setAiSwitch(system, true)).status).toBe(200);
    const on = await askAgain(itemId);
    expect(on.body.proposalState).toBe("shown");
    expect(valuesOf(on).map((shown) => shown.valueId)).toEqual(valuesOf(first).map((shown) => shown.valueId));
    expect(captureCalls(system), "the stored proposal was read back, the assistant was asked once").toHaveLength(1);
  });

  it("fr_024 switching one field off and on between two views takes its values out and puts them back", async () => {
    const itemId = itemOwnedBy(CASE, U1);
    const first = await openAndRequest(system, U1, itemId);
    const summaryId = valuesOfField(first, "summary")[0].valueId;

    expect((await setFieldMode(system, "summary", "off")).status).toBe(200);
    expect(valuesOf(await askAgain(itemId)).map((shown) => shown.valueId)).not.toContain(summaryId);

    expect((await setFieldMode(system, "summary", "suggest")).status).toBe(200);
    expect(valuesOf(await askAgain(itemId)).map((shown) => shown.valueId)).toContain(summaryId);
  });

  it("fr_024 the item opened first is not blocked by any of this", async () => {
    const itemId = itemOwnedBy(CASE, U1);
    expect((await setAiSwitch(system, false)).status).toBe(200);
    const opened = await openItem(system, await system.tokenFor(U1), itemId);
    expect(opened.status, opened.text).toBe(200);
  });
});
