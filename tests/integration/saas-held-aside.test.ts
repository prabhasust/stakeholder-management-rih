// F-041 T039: T-HLD-01 to T-HLD-03, the held-aside part of T-WH-08, and a failure that is not worth retrying
// (FR-013; NFR-AVL-11, NFR-INT-03; IT-79, SC-005). The list `["general"]` is a test-only value (DEC-F041-03).
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { OutboundRecord } from "../../packages/saas-domain/types";
import { seedSourceRecord } from "../helpers/saas-harness";
import { administratorUser, engagerUser, offersAtMock, saasCalls } from "../helpers/saas-system";
import { delivery, postDelivery } from "../helpers/saas-webhook";
import { startSystem, type StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
let token: string;
let approved: string[];
let location: string | undefined;
/** What the source reader answers instead of the seed, by item. */
const changedSources = new Map<string, OutboundRecord | "not_found">();
const administrator = administratorUser();

beforeAll(async () => {
  system = await startSystem({
    saas: {
      approvedDataClasses: () => approved,
      processingLocation: () => location,
      sourceReader: { read: async (_caller, itemRef) => changedSources.get(itemRef) ?? seedSourceRecord(itemRef) },
    },
    write: () => undefined,
  });
  token = await system.tokenFor(administrator.hubUserId);
}, 240_000);

afterAll(async () => {
  await system?.stop();
});

beforeEach(() => {
  approved = ["general"];
  location = "Australia";
  changedSources.clear();
  system.saas.setFault("none");
  system.records.setFault("none");
});

async function askToSend(itemRef: string): Promise<{ sendRequestId: string; itemRef: string }> {
  const reply = await saasCalls(system).send(token, itemRef);
  expect(reply.status).toBe(202);
  const { sendRequestId } = reply.json() as { sendRequestId: string };
  return { sendRequestId, itemRef: `saas-send:${sendRequestId}` };
}

const stateOf = async (sendRequestId: string) =>
  (await system.saas.requests()).find((request) => request.sendRequestId === sendRequestId)?.state;
const alertsFor = (itemRef: string) => system.saas.supportAlerts().filter((alert) => alert.itemRef === itemRef);
const runSend = () => system.saas.runJob("saas-send");
const createdFor = (sendRequestId: string) =>
  offersAtMock(system).filter((call) => call.idempotencyKey === sendRequestId && call.status === 201);

async function heldAsideAction(itemRef: string, action: "send-back" | "discard", body?: Record<string, string>) {
  const bearer = system.background.issueBearer("hub-administrator", administrator.hubUserId, administrator.groupIds);
  const reply = await fetch(`http://127.0.0.1:${system.background.service.port}/v1/held-aside-items/${itemRef}/${action}`, {
    method: "POST",
    headers: { authorization: `Bearer ${bearer}`, "idempotency-key": randomUUID(), ...(body ? { "content-type": "application/json" } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  await system.background.service.idle();
  return reply.status;
}

describe("T-HLD-01 the product is down for one run", () => {
  it("keeps the sends, leaves the rest of the hub working, and delivers each once after recovery", async () => {
    const createdBefore = system.saas.mock.offeredRecords(system.saas.runId).length;
    system.saas.setFault("down");
    const sends = [await askToSend("COM-001"), await askToSend("COM-002"), await askToSend("COM-003")];

    const run = await runSend();

    expect([run.itemsWaiting, run.itemsDone, run.itemsHeldAside]).toEqual([3, 0, 0]);
    const calls = saasCalls(system);
    // Signing in, then reading and searching records as a person who works with them.
    const reader = await system.tokenFor(engagerUser().hubUserId);
    expect((await calls.call("/api/me", reader)).status).toBe(200);
    expect((await calls.call("/api/v1/records/issue?fields=title&pageSize=5", reader)).status).toBe(200);
    const search = await calls.call("/api/v1/records/issue/search", reader, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ keyword: "the", fields: ["title"], pageSize: 5 }),
    });
    expect(search.status).toBe(200);

    system.saas.setFault("none");
    await runSend();
    await runSend();

    for (const send of sends) {
      expect(await stateOf(send.sendRequestId)).toBe("delivered");
      expect(createdFor(send.sendRequestId)).toHaveLength(1);
    }
    expect(system.saas.mock.offeredRecords(system.saas.runId)).toHaveLength(createdBefore + 3);
  }, 90_000);
});

const original = (itemRef: string) => seedSourceRecord(itemRef) as OutboundRecord;

describe("T-HLD-02 something changed between asking and delivering", () => {
  it.each<[string, string, (itemRef: string) => void]>([
    ["the approved list narrowed to nothing", "COM-004", () => { approved = []; }],
    ["the processing location changed", "COM-005", () => { location = "elsewhere"; }],
    ["the source was removed, or the user may no longer see it", "COM-006", (ref) => { changedSources.set(ref, "not_found"); }],
    ["the source moved to a ring-fenced scope", "COM-007", (ref) => {
      changedSources.set(ref, { ...original(ref), source: { ...original(ref).source, scope: "retail-facing" } });
    }],
    ["the source became restricted", "COM-008", (ref) => {
      changedSources.set(ref, { ...original(ref), source: { ...original(ref).source, sensitivity: "restricted" } });
    }],
    ["a field's class was raised", "COM-009", (ref) => { changedSources.set(ref, { ...original(ref), fieldClasses: { title: "restricted" } }); }],
    ["a held value changed", "COM-010", (ref) => { changedSources.set(ref, { ...original(ref), title: "A different title" }); }],
    // The product owner's decision of 8 December 2026: without the ring-fenced scopes the send ends, it does not wait.
    ["the record store is down, so the ring-fenced scopes cannot be read", "COM-011", () => { system.records.setFault("down"); }],
  ])("sends nothing and tells support once when %s", async (_case, source, change) => {
    const send = await askToSend(source);
    const offers = offersAtMock(system).length;
    change(source);

    await runSend();
    await runSend();

    expect(await stateOf(send.sendRequestId)).toBe("not_sent");
    expect(offersAtMock(system)).toHaveLength(offers);
    const alerts = alertsFor(send.itemRef);
    expect(alerts).toHaveLength(1);
    expect(Object.keys(alerts[0]!).sort()).toEqual(["alertId", "failureCategory", "itemRef", "jobId", "occurredAt", "runId"]);
    expect(alerts[0]).toMatchObject({ jobId: "saas-send", failureCategory: "forbidden" });
    expect(JSON.stringify(alerts[0])).not.toContain(original(source).title);
    // It is final, even once the record store is back: there is nothing held aside to send back.
    system.records.setFault("none");
    expect(await heldAsideAction(send.itemRef, "send-back")).toBe(409);
  }, 60_000);
});

describe("T-HLD-03 the product is down for three runs", () => {
  async function holdAside(source: string) {
    const send = await askToSend(source);
    system.saas.setFault("down");
    for (const runNumber of [1, 2]) {
      await runSend();
      expect([await stateOf(send.sendRequestId), alertsFor(send.itemRef).length], `run ${runNumber}`).toEqual(["pending", 0]);
    }
    await runSend();
    expect(await stateOf(send.sendRequestId)).toBe("held_aside");
    expect(alertsFor(send.itemRef)).toMatchObject([{ jobId: "saas-send", failureCategory: "unavailable" }]);
    system.saas.setFault("none");
    return send;
  }

  it("holds the send aside with one alert, and a send-back delivers it once", async () => {
    const send = await holdAside("COM-011");

    expect(await heldAsideAction(send.itemRef, "send-back")).toBe(202);

    expect(await stateOf(send.sendRequestId)).toBe("delivered");
    expect(createdFor(send.sendRequestId)).toHaveLength(1);
  }, 90_000);

  it("closes the send when it is discarded, and sends nothing", async () => {
    const send = await holdAside("COM-012");

    expect(await heldAsideAction(send.itemRef, "discard", { reasonCategory: "no-longer-needed" })).toBe(200);
    await runSend();

    expect(await stateOf(send.sendRequestId)).toBe("discarded");
    expect(createdFor(send.sendRequestId)).toHaveLength(0);
  }, 90_000);
});

describe("a failure that a retry cannot mend", () => {
  it("holds the send aside in the first run", async () => {
    const send = await askToSend("COM-013");
    system.saas.setFault("bad_data");

    const run = await runSend();

    expect(run.itemsHeldAside).toBe(1);
    expect(await stateOf(send.sendRequestId)).toBe("held_aside");
    expect(alertsFor(send.itemRef)).toMatchObject([{ failureCategory: "bad_data" }]);
  }, 60_000);
});

describe("T-WH-08 a read-back that keeps failing", () => {
  it("is held aside after three runs with one alert, and a send-back records one outcome", async () => {
    const body = delivery({ recordId: "SAAS-REC-014", changedAt: new Date(Date.now() - 400 * 86_400_000).toISOString() });
    const eventId = body.eventId as string;
    const itemRef = `saas-webhook-readback:${eventId}`;
    const secret = system.saas.secrets.getSecret("saas-webhook-secret");
    await postDelivery(system.addresses.backend!, system.certificate, secret, JSON.stringify(body));
    system.saas.setFault("down");
    const run = () => system.saas.runJob("saas-webhook-readback");

    await run();
    await run();
    expect(alertsFor(itemRef)).toEqual([]);
    await run();

    expect(alertsFor(itemRef)).toMatchObject([{ jobId: "saas-webhook-readback", failureCategory: "unavailable" }]);
    expect(system.saas.webhookOutcomes().filter((outcome) => outcome.eventId === eventId)).toEqual([]);

    system.saas.setFault("none");
    expect(await heldAsideAction(itemRef, "send-back")).toBe(202);
    await run();

    expect(system.saas.webhookOutcomes().filter((outcome) => outcome.eventId === eventId)).toMatchObject([{ result: "processed" }]);
  }, 90_000);
});
