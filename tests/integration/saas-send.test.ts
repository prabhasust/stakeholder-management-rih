// F-041 T022: T-SEND-01 to T-SEND-04 and T-CTR-01 for send replies, through the started system
// (FR-010, FR-012; NFR-INT-13). The list `["general"]` is a test-only value (DEC-F041-03).
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { startLocalSystem } from "../../scripts/local-system/start-system";
import { callBackend } from "../helpers/record-doors";
import { seedSourceReader, seedSourceRecord } from "../helpers/saas-harness";
import { accessEventTypes, administratorUser, offersAtMock, saasBffContract, saasCalls } from "../helpers/saas-system";
import { startSystem, type StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
let token: string;
let approved: string[] = [];
const administrator = administratorUser();

beforeAll(async () => {
  system = await startSystem({ saas: { approvedDataClasses: () => approved, sourceReader: seedSourceReader() }, write: () => undefined });
  token = await system.tokenFor(administrator.hubUserId);
}, 240_000);

afterAll(async () => {
  await system?.stop();
});

beforeEach(() => {
  approved = ["general"];
});

describe("T-SEND-03 the hub never sends on its own", () => {
  it("runs both jobs, a delivery included, with nothing asked for and offers the product nothing", async () => {
    await system.saas.mock.deliver(system.saas.runId, { variant: "signed", eventId: "SAAS-EVT-003" });

    const runs = [
      await system.saas.runJob("saas-send"),
      await system.saas.runJob("saas-webhook-readback"),
      await system.saas.runJob("saas-send"),
    ];

    expect(runs.map((run) => [run.jobId, run.outcome, run.itemsHandled])).toEqual([
      ["saas-send", "succeeded", 0], ["saas-webhook-readback", "succeeded", 1], ["saas-send", "succeeded", 0],
    ]);
    expect(offersAtMock(system)).toEqual([]);
  }, 60_000);
});

describe("T-SEND-01 with the catalogue's empty list", () => {
  it("answers 422 not_sent, records who asked and calls the product for nothing", async () => {
    approved = [];
    const requestId = randomUUID();

    const reply = await saasCalls(system).send(token, "COM-001", { requestId });

    expect(reply.status).toBe(422);
    expect(reply.json()).toMatchObject({ type: "urn:srih:problem:not_sent", title: "The record was not sent.", detail: "Nothing left the hub." });
    expect(saasBffContract.validate("Problem", reply.json())).toEqual([]);
    const [recorded] = (await system.saas.requests()).filter((request) => request.requestIdentifier === requestId);
    expect(recorded).toMatchObject({ state: "refused", refusalDetail: "no_class_approved", requestedBy: { userId: administrator.hubUserId } });
    expect(offersAtMock(system)).toEqual([]);
  }, 60_000);

  it("answers 404 for a source that is not there, with one body", async () => {
    const reply = await saasCalls(system).send(token, "NO-SUCH-ITEM");

    expect(reply.status).toBe(404);
    expect(saasBffContract.validate("Problem", reply.json())).toEqual([]);
  }, 60_000);
});

describe("T-SEND-02 a send traces to the user's request", () => {
  it("holds it pending, then delivers it under the request's identifier and the send request id", async () => {
    const requestId = randomUUID();

    const reply = await saasCalls(system).send(token, "COM-002", { requestId });

    expect(reply.status).toBe(202);
    const receipt = reply.json() as { sendRequestId: string; state: string };
    expect(saasBffContract.validate("SendRequestReceipt", receipt)).toEqual([]);
    const find = async () => (await system.saas.requests()).find((request) => request.sendRequestId === receipt.sendRequestId);
    expect(await find()).toMatchObject({ state: "pending", requestIdentifier: requestId, requestedBy: { userId: administrator.hubUserId } });

    const run = await system.saas.runJob("saas-send");

    expect(await find()).toMatchObject({ state: "delivered", requestIdentifier: requestId, requestedBy: { userId: administrator.hubUserId } });
    const offer = offersAtMock(system).at(-1);
    expect(offer).toMatchObject({ requestId, idempotencyKey: receipt.sendRequestId, status: 201 });
    expect(offer?.requestId).not.toBe(run.requestIdentifier);
    const record = seedSourceRecord("COM-002");
    expect(record !== "not_found" && offer?.fields).toStrictEqual(record !== "not_found" && { subject: record.title, occursOn: record.date });
  }, 60_000);
});

describe("T-SEND-04 a repeated request is one request", () => {
  const requestsMade = async () => (await system.saas.requests()).length;

  it("gives the same receipt for repeats, one at a time or at once, and one record at the product", async () => {
    const calls = saasCalls(system);
    const [before, offersBefore] = [await requestsMade(), offersAtMock(system).length];
    const key = randomUUID();

    const replies = await Promise.all([calls.send(token, "COM-003", { key }), calls.send(token, "COM-003", { key })]);
    replies.push(await calls.send(token, "COM-003", { key }));

    expect(replies.map((reply) => reply.status)).toEqual([202, 202, 202]);
    expect(new Set(replies.map((reply) => reply.json().sendRequestId)).size).toBe(1);
    expect(await requestsMade()).toBe(before + 1);
    await system.saas.runJob("saas-send");
    await system.saas.runJob("saas-send");
    expect(offersAtMock(system)).toHaveLength(offersBefore + 1);

    const otherBody = await calls.send(token, "COM-004", { key });
    expect(otherBody.status).toBe(409);
    expect(otherBody.json().type).toBe("urn:srih:problem:conflict");
    expect(await requestsMade()).toBe(before + 1);
  }, 60_000);

  it("keeps a refusal too", async () => {
    approved = [];
    const calls = saasCalls(system);
    const before = await requestsMade();
    const key = randomUUID();

    expect((await calls.send(token, "COM-005", { key })).status).toBe(422);
    expect((await calls.send(token, "COM-005", { key })).status).toBe(422);
    expect(await requestsMade()).toBe(before + 1);
  }, 60_000);

  it.each([["no key", undefined], ["a key that is not a UUID", "abc"]])("refuses %s, naming the header", async (_case, key) => {
    const reply = await saasCalls(system).call("/api/v1/saas/send-requests", token, {
      method: "POST",
      headers: { "content-type": "application/json", ...(key ? { "idempotency-key": key } : {}) },
      body: JSON.stringify({ sourceItemRef: "COM-001" }),
    });

    expect(reply.status).toBe(400);
    expect(reply.json()).toMatchObject({ field: "Idempotency-Key" });
  }, 60_000);

  it("refuses a body with anything more than the source item", async () => {
    const events = system.saas.accessEvents().length;
    const reply = await saasCalls(system).call("/api/v1/saas/send-requests", token, {
      method: "POST",
      headers: { "content-type": "application/json", "idempotency-key": randomUUID() },
      body: JSON.stringify({ sourceItemRef: "COM-001", title: "typed by the caller" }),
    });

    expect(reply.status).toBe(400);
    expect(reply.json()).toMatchObject({ field: "sourceItemRef" });
    expect(accessEventTypes(system, events)).toEqual([]);
  }, 60_000);
});

describe("T-SEND-05 a scope ring-fenced while a send waits stops it (Constitution P7)", () => {
  /** The hub administrator's own settings change, through the backend, as a person would make it. */
  async function ringFence(scopes: string[]) {
    const row = system.records.readRows("srih_settings").find((candidate) => candidate.srih_key === "access.ringFencedScopes")!;
    const saved = await callBackend(system, token, "PUT", "/api/v1/access/settings/access.ringFencedScopes", {
      body: { value: scopes },
      headers: { "if-match": system.records.readVersion("srih_settings", String(row.srih_settingid))!, "idempotency-key": randomUUID() },
    });
    expect(saved.status, saved.text).toBe(200);
  }

  afterAll(() => system.records.reset());

  it("ends not_sent at delivery, offers the product nothing and refuses the next request", async () => {
    const calls = saasCalls(system);
    const asked = await calls.send(token, "COM-001");
    expect(asked.status).toBe(202);
    const { sendRequestId } = asked.json() as { sendRequestId: string };
    const offersBefore = offersAtMock(system).length;

    await ringFence(["retail-facing", "network"]);
    await system.saas.runJob("saas-send");

    const recorded = (await system.saas.requests()).find((request) => request.sendRequestId === sendRequestId);
    expect(recorded).toMatchObject({ state: "not_sent", refusalDetail: "no_field_passes" });
    expect(offersAtMock(system)).toHaveLength(offersBefore);
    expect((await calls.send(token, "COM-001")).status).toBe(422);
  }, 60_000);
});

describe("the test-only start options", () => {
  it("are refused without the test harness, before anything starts", async () => {
    const result = await startLocalSystem({ ports: "free", saas: { approvedDataClasses: () => ["general"] }, env: {}, write: () => undefined });

    expect(result.ok).toBe(false);
    expect(!result.ok && result.reason).toMatch(/only for tests/);
  });
});
