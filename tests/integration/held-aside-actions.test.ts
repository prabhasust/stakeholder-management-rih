// T070 (tag stand-in:F-006,F-008): what a hub administrator may do with a held-aside item, and what is recorded where
// (FR-005, D-Q5, D-B2, DEC-F012-05, SC-008, FS-ACC-10, NFR-SEC-A03, NFR-SEC-A05, T-03, T-12, T-17, TM P-05, TS-14).
import { afterEach, describe, expect, it } from "vitest";
import { startServiceHarness, type ServiceHarness } from "../support/background-harness";
import { fixedItems, holdOneItemAside, itemsOf, runsOf } from "../support/background-helpers";

let harness: ServiceHarness | undefined;
afterEach(async () => {
  await harness?.stop();
  harness = undefined;
});

const FREE_TEXT = "free-text-note-for-the-audit-record-only";

async function heldAsideHarness(): Promise<{ current: ServiceHarness; itemRef: string }> {
  const current = await startServiceHarness({ items: fixedItems(1) });
  harness = current;
  const held = await holdOneItemAside(current);
  return { current, itemRef: held.itemRef };
}

describe("send back", () => {
  it("gives 202, processes the item in a send-back run, and keeps the user id in the audit record only", async () => {
    const { current, itemRef } = await heldAsideHarness();
    const reply = await current.call("POST", `/v1/held-aside-items/${itemRef}/send-back`, { bearer: current.bearer.administrator });
    expect(reply.status).toBe(202);
    await current.service.idle();

    const audit = current.audit.records.find((record) => record.action === "held-aside.send-back");
    expect(audit).toMatchObject({ userId: "user-admin-1", itemRef });
    const [sendBackRun] = await runsOf(current);
    expect(sendBackRun).toMatchObject({ startedBy: "send-back", outcome: "succeeded", itemsDone: 1 });
    expect(sendBackRun.heldAsideActions?.[0]).toEqual({ action: "send-back", at: expect.any(String), auditRecordRef: audit?.auditRecordId, itemRef });
    expect(JSON.stringify(await runsOf(current))).not.toContain("user-admin-1");
    expect((await itemsOf(current))[0].state).toBe("done");
  });

  it("answers 409 for an item that is not held aside and 404 for an unknown one", async () => {
    const { current, itemRef } = await heldAsideHarness();
    await current.call("POST", `/v1/held-aside-items/${itemRef}/send-back`, { bearer: current.bearer.administrator });
    await current.service.idle();
    expect((await current.call("POST", `/v1/held-aside-items/${itemRef}/send-back`, { bearer: current.bearer.administrator })).status).toBe(409);
    expect((await current.call("POST", "/v1/held-aside-items/no-such-item/send-back", { bearer: current.bearer.administrator })).status).toBe(404);
  });
});

describe("discard", () => {
  it("refuses a discard without a reason category with 400 reason-required and changes nothing", async () => {
    const { current, itemRef } = await heldAsideHarness();
    const reply = await current.call("POST", `/v1/held-aside-items/${itemRef}/discard`, { bearer: current.bearer.administrator, body: { reason: FREE_TEXT } });
    expect(reply.status).toBe(400);
    expect((reply.body as { type: string }).type).toBe("urn:srih:problem:reason-required");
    expect((await itemsOf(current))[0].state).toBe("held-aside");
    expect(current.audit.records.some((record) => record.action === "held-aside.discard")).toBe(false);
  });

  it("discards with a category and free text, keeping the text and the user id in the audit record only", async () => {
    const { current, itemRef } = await heldAsideHarness();
    const logged: string[] = [];
    const writeOut = process.stdout.write;
    const writeErr = process.stderr.write;
    process.stdout.write = ((text: string) => { logged.push(String(text)); return true; }) as typeof process.stdout.write;
    process.stderr.write = ((text: string) => { logged.push(String(text)); return true; }) as typeof process.stderr.write;
    let reply: Awaited<ReturnType<ServiceHarness["call"]>>;
    try {
      reply = await current.call("POST", `/v1/held-aside-items/${itemRef}/discard`, {
        bearer: current.bearer.administrator,
        body: { reasonCategory: "no-longer-needed", reason: FREE_TEXT },
      });
    } finally {
      process.stdout.write = writeOut;
      process.stderr.write = writeErr;
    }

    expect(reply.status).toBe(200);
    expect(reply.body).toMatchObject({ itemRef, state: "discarded" });
    const audit = current.audit.records.find((record) => record.action === "held-aside.discard");
    expect(audit).toMatchObject({ userId: "user-admin-1", discardReasonCategory: "no-longer-needed", discardReason: FREE_TEXT });

    const everywhereElse = JSON.stringify([reply.body, await runsOf(current), logged]);
    expect(everywhereElse).not.toContain(FREE_TEXT);
    expect(everywhereElse).not.toContain("user-admin-1");
    const action = (await runsOf(current)).flatMap((run) => run.heldAsideActions ?? [])[0];
    expect(action).toMatchObject({ action: "discard", reasonCategory: "no-longer-needed", auditRecordRef: audit?.auditRecordId, itemRef });
  });
});

describe("who may act, and the audit log", () => {
  it("gives a non-administrator 403 and an audit record held-aside.action-refused", async () => {
    const { current, itemRef } = await heldAsideHarness();
    for (const bearer of [current.bearer.hubUser, current.bearer.support, current.bearer.scenarioEngine]) {
      const reply = await current.call("POST", `/v1/held-aside-items/${itemRef}/send-back`, { bearer });
      expect(reply.status).toBe(403);
    }
    expect(current.audit.records.filter((record) => record.action === "held-aside.action-refused")).toHaveLength(3);
    expect((await itemsOf(current))[0].state).toBe("held-aside");
  });

  it("refuses content without an elevation, for an administrator and for UST support, and gives it with the test elevation", async () => {
    const { current, itemRef } = await heldAsideHarness();
    for (const bearer of [current.bearer.administrator, current.bearer.support]) {
      const reply = await current.call("GET", `/v1/held-aside-items/${itemRef}/content`, { bearer });
      expect(reply.status).toBe(403);
      expect((reply.body as { type: string }).type).toBe("urn:srih:problem:elevation-required");
    }
    expect(current.audit.records.filter((record) => record.action === "held-aside.content-refused").length).toBeGreaterThanOrEqual(2);

    current.elevation.approve("elev-1", "user-admin-1");
    const allowed = await current.call("GET", `/v1/held-aside-items/${itemRef}/content`, { bearer: current.bearer.administrator, headers: { "x-elevation-ref": "elev-1" } });
    expect(allowed.status).toBe(200);
    expect(allowed.body).toMatchObject({ itemRef, scope: "synthetic:general", sensitivity: "general", dataClass: "general" });
    expect(current.audit.records.some((record) => record.action === "held-aside.content-read" && record.elevationRef === "elev-1")).toBe(true);

    const hubUser = await current.call("GET", `/v1/held-aside-items/${itemRef}/content`, { bearer: current.bearer.hubUser, headers: { "x-elevation-ref": "elev-1" } });
    expect(hubUser.status).toBe(403);
  });

  it("still lists an untouched item when the clock is moved far ahead", async () => {
    const { current, itemRef } = await heldAsideHarness();
    current.clock.advance(400 * 24 * 60 * 60_000);
    const list = await current.call("GET", "/v1/held-aside-items", { bearer: current.bearer.administrator });
    expect((list.body as { items: Array<{ itemRef: string }> }).items.map((item) => item.itemRef)).toContain(itemRef);
  });

  it("answers 503 and changes nothing when the audit log is down", async () => {
    const { current, itemRef } = await heldAsideHarness();
    current.audit.setDown(true);
    const discard = await current.call("POST", `/v1/held-aside-items/${itemRef}/discard`, { bearer: current.bearer.administrator, body: { reasonCategory: "other" } });
    const sendBack = await current.call("POST", `/v1/held-aside-items/${itemRef}/send-back`, { bearer: current.bearer.administrator });
    expect([discard.status, sendBack.status]).toEqual([503, 503]);
    current.audit.setDown(false);
    expect((await itemsOf(current))[0].state).toBe("held-aside");
  });
});
