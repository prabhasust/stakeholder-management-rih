// The messaging mock asked directly over HTTPS, the way CON-22 will ask it (F-040 T018; FR-014, FR-018 to FR-021,
// FR-024). Every reply is checked against the contract by the harness (T-CTR-01).
// Tests: T-MCK-03 to T-MCK-07, T-SEED-04, and the route halves of MSG-02 to MSG-08.
import "../support/offline-setup";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createMockControlServer } from "../../mocks/shared/mock-control-server";
import { sendRequest } from "../helpers/identity-mock-harness";
import {
  HELD_ASIDE, QUEUE, SUBSCRIPTION, TOPIC, WORKFLOW, sampleBody, startMessagingHarness, type MessagingHarness, type MessagingReply,
} from "../helpers/con-22-harness";

const RUN_START = new Date();
const MINUTE = 60_000;
const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-020.json", "utf8")) as {
  records: Array<{ itemId: string; dateOffset: number; mockSeedForm: { entityRole?: string; body?: { eventKind: string } } }>;
};

let harness: MessagingHarness;
beforeAll(async () => { harness = await startMessagingHarness({ runStart: RUN_START, slowDelayMilliseconds: 300 }); }, 60_000);
afterEach(() => {
  harness.manager.setFault(harness.runId, "none");
  harness.mock.resetRun(harness.runId);
});
afterAll(async () => { await harness?.close(); });

/** Peek-Locks and deletes until the store is empty; returns what was delivered. */
async function drain(path: string): Promise<Array<{ id?: string; sequenceNumber: number; text: string }>> {
  const delivered: Array<{ id?: string; sequenceNumber: number; text: string }> = [];
  for (;;) {
    const reply = await harness.call("POST", `${path}/messages/head?timeout=1`);
    if (reply.status === 204) return delivered;
    const properties = reply.properties();
    delivered.push({ id: properties.MessageId, sequenceNumber: properties.SequenceNumber, text: reply.text });
    expect((await settle("DELETE", path, reply)).status).toBe(200);
  }
}

function settle(method: "DELETE" | "PUT", path: string, locked: MessagingReply): Promise<MessagingReply> {
  const { MessageId, SequenceNumber, LockToken } = locked.properties();
  return harness.call(method, `${path}/messages/${encodeURIComponent(MessageId ?? String(SequenceNumber))}/${LockToken}`);
}

const statusText = () => JSON.stringify(harness.mock.statusView(harness.runId));
const idsIn = (entity: string) => harness.mock.statusView(harness.runId).entities.find((candidate) => candidate.entity === entity)?.messages.map((message) => message.messageId) ?? [];

describe("the seed as the mock holds it (data-model section 9)", () => {
  it("gives the queue MSG-0001, the malformed fixture, the odd messages and last a second copy of MSG-0001", async () => {
    const odd = seed.records.filter((record) => record.mockSeedForm.entityRole === "queue").map((record) => record.itemId);
    const delivered = await drain(QUEUE);
    expect(delivered.map((message) => message.id)).toEqual([odd[0], "MSG-FAULT-MALFORMED", ...odd.slice(1), "MSG-0001"]);
    expect(delivered.at(-1)?.sequenceNumber).not.toBe(delivered[0].sequenceNumber);
    expect(delivered.at(-1)?.text).toBe(delivered[0].text);
    expect(() => JSON.parse(delivered[1].text)).toThrow();
  });

  it("t_seed_04 re-bases each event time to the run's start, none later than it", async () => {
    const delivered = [...await drain(QUEUE), ...await drain(SUBSCRIPTION)].filter((message) => message.id !== "MSG-FAULT-MALFORMED");
    expect(delivered).toHaveLength(19);
    for (const message of delivered) {
      const record = seed.records.find((candidate) => candidate.itemId === message.id);
      const eventTime = (JSON.parse(message.text) as { eventTime: string }).eventTime;
      expect(eventTime, message.id).toBe(new Date(RUN_START.getTime() + (record?.dateOffset ?? 0) * MINUTE).toISOString());
      expect(Date.parse(eventTime)).toBeLessThanOrEqual(RUN_START.getTime());
    }
  });
});

describe("message rules over the routes", () => {
  it("msg_02 keeps one copy of a repeated send and logs it as a duplicate", async () => {
    harness.mock.emptyRun(harness.runId);
    expect((await harness.send(QUEUE, "MSG-T-1", sampleBody())).status).toBe(201);
    expect((await harness.send(QUEUE, "MSG-T-1", sampleBody())).status).toBe(201);
    expect(harness.mock.requestLog(harness.runId).slice(-2).map((entry) => entry.outcome)).toEqual(["stored", "duplicate"]);
    expect((await drain(QUEUE)).map((message) => message.id)).toEqual(["MSG-T-1"]);
  });

  it("msg_07 gives a topic send to the subscription", async () => {
    harness.mock.emptyRun(harness.runId);
    await harness.send(TOPIC, "MSG-T-2", sampleBody());
    expect((await drain(SUBSCRIPTION)).map((message) => message.id)).toEqual(["MSG-T-2"]);
    expect(await drain(QUEUE)).toEqual([]);
  });

  it("msg_05 answers 410 for a lock already used or never given", async () => {
    harness.mock.emptyRun(harness.runId);
    await harness.send(QUEUE, "MSG-T-3", sampleBody());
    const locked = await harness.call("POST", `${QUEUE}/messages/head`);
    expect((await settle("DELETE", QUEUE, locked)).status).toBe(200);
    expect((await settle("DELETE", QUEUE, locked)).status).toBe(410);
    expect((await harness.call("PUT", `${QUEUE}/messages/MSG-T-3/${randomUUID()}`)).status).toBe(410);
  });

  it("msg_04 holds a message aside after ten deliveries, where reading it never moves it again", async () => {
    harness.mock.emptyRun(harness.runId);
    await harness.send(QUEUE, "MSG-T-4", sampleBody());
    for (let delivery = 1; delivery <= 10; delivery += 1) {
      const locked = await harness.call("POST", `${QUEUE}/messages/head`);
      expect(locked.properties().DeliveryCount).toBe(delivery);
      await settle("PUT", QUEUE, locked);
    }
    expect((await harness.call("POST", `${QUEUE}/messages/head`)).status).toBe(204);
    for (let reading = 0; reading < 12; reading += 1) {
      const held = await harness.call("POST", `${QUEUE}/$DeadLetterQueue/messages/head`);
      expect(held.properties()).toMatchObject({ MessageId: "MSG-T-4", DeadLetterReason: "MaxDeliveryCountExceeded" });
      expect((await settle("PUT", `${QUEUE}/$DeadLetterQueue`, held)).status).toBe(200);
    }
  });

  it("msg_06 refuses an unknown entity and a body over 256 KB, and accepts a body it cannot read", async () => {
    harness.mock.emptyRun(harness.runId);
    expect((await harness.send("/srih-other-queue", "MSG-T-5", sampleBody())).status).toBe(404);
    expect((await harness.call("POST", `${TOPIC}/messages/head`)).status).toBe(404);
    expect((await harness.send(QUEUE, "MSG-T-6", Buffer.alloc(256 * 1024 + 1, "a"))).status).toBe(413);
    expect((await harness.send(QUEUE, "MSG-T-7", "not json at all")).status).toBe(201);
    expect((await drain(QUEUE)).map((message) => message.text)).toEqual(["not json at all"]);
  });

  it("keeps the held-aside properties of a forwarded message", async () => {
    harness.mock.emptyRun(harness.runId);
    await harness.send(HELD_ASIDE, "HELD-Q-7", "bytes", { "content-type": "application/octet-stream", "srih-held-reason": "malformed", "srih-original-message-id": "foreign id 1" });
    const locked = await harness.call("POST", `${HELD_ASIDE}/messages/head`);
    expect(locked.headers["srih-held-reason"]).toBe("malformed");
    expect(locked.headers["srih-original-message-id"]).toBe("foreign id 1");
    expect(locked.text).toBe("bytes");
  });

  it("msg_08 accepts a known workflow once for a tracking id and refuses an unknown name", async () => {
    const headers = { "content-type": "application/json", "x-ms-client-tracking-id": "MSG-T-8" };
    const body = JSON.stringify({ messageId: "MSG-T-8", ...sampleBody() });
    const first = await harness.call("POST", WORKFLOW, { headers, body });
    const again = await harness.call("POST", WORKFLOW, { headers, body });
    expect([first.status, again.status]).toEqual([202, 202]);
    expect(first.headers["x-srih-duplicate"]).toBeUndefined();
    expect(again.headers["x-srih-duplicate"]).toBe("true");
    expect(again.headers["x-ms-workflow-run-id"]).toBe(first.headers["x-ms-workflow-run-id"]);
    expect(harness.mock.statusView(harness.runId).workflowRuns).toBe(1);
    expect((await harness.call("POST", WORKFLOW.replace("srih-sim-event-relay", "srih-unknown"), { headers, body })).status).toBe(404);
  });

  it("msg_09 logs the caller's request id, identity, field names and classes, never a value or a token", async () => {
    harness.mock.emptyRun(harness.runId);
    const requestId = randomUUID();
    await harness.send(QUEUE, "MSG-T-9", { ...sampleBody(), recordId: "VALUE-NEVER-LOGGED" }, { "x-ms-client-request-id": requestId });
    const entry = harness.mock.requestLog(harness.runId).at(-1);
    expect(entry).toMatchObject({ requestId, callerClientId: "srih-sim-messaging", audience: "https://servicebus.azure.net", operationId: "sendMessage", entity: "srih-hub-events", messageId: "MSG-T-9", outcome: "stored" });
    expect(entry?.fields.map((field) => `${field.name}:${field.dataClass}`)).toEqual(["messageId:general", "eventKind:general", "recordId:general", "eventTime:general", "scope:general", "sensitivity:general"]);
    const logged = JSON.stringify(harness.mock.requestLog(harness.runId));
    expect(logged).not.toContain("VALUE-NEVER-LOGGED");
    expect(logged).not.toContain(await harness.tokenFor("https://servicebus.azure.net"));
  });
});

describe("t_mck_03 the description", () => {
  it("states versions, the twelve rules, the maximum deliveries and what is left out", async () => {
    const reply = await sendRequest(Buffer.from(harness.certificatePem), `${harness.url}/_srih/description`);
    const description = reply.json() as { mockVersion: string; copies: string; contractVersion: string; rules: Array<{ ruleId: string; appliedByMock: boolean }>; maximumDeliveries: Record<string, number>; leftOut: string[]; simulated: boolean };
    expect(reply.status).toBe(200);
    expect(description.mockVersion).toBe("1.0.0");
    expect(description.contractVersion).toBe("1.0.0");
    expect(description.copies).toContain("2017-04");
    expect(description.copies).toContain("2016-10-01");
    expect(description.rules.map((rule) => rule.ruleId)).toEqual(Array.from({ length: 12 }, (_, index) => `MSG-${String(index + 1).padStart(2, "0")}`));
    expect(Object.values(description.maximumDeliveries)).toEqual([10, 10, 2000]);
    expect(description.leftOut).toEqual(expect.arrayContaining(["AMQP", "subscription filters and rules", "geo-replication"]));
    expect(description.simulated).toBe(true);
  });
});

describe("t_mck_04 and t_mck_05 reset and status view", () => {
  it("returns to the seed after sends, receives, settles, a held-aside move and a workflow run", async () => {
    const seeded = statusText();
    await harness.send(QUEUE, "MSG-T-10", sampleBody());
    await harness.send(HELD_ASIDE, "HELD-Q-1", "bytes", { "srih-held-reason": "malformed" });
    await settle("DELETE", QUEUE, await harness.call("POST", `${QUEUE}/messages/head`));
    await harness.call("POST", WORKFLOW, { headers: { "content-type": "application/json", "x-ms-client-tracking-id": "MSG-T-10" }, body: "{}" });
    expect(statusText()).not.toBe(seeded);
    expect(harness.mock.resetRun(harness.runId)).toBe(true);
    expect(statusText()).toBe(seeded);
    // The detection record is the seed's too: a seeded id is still known, a test's id is not.
    await harness.send(QUEUE, "MSG-0001", sampleBody());
    await harness.send(QUEUE, "MSG-T-10", sampleBody());
    expect(harness.mock.requestLog(harness.runId).map((entry) => entry.outcome)).toEqual(["duplicate", "stored"]);
  });

  it("shows ids, event kinds, entity and held-aside reasons, marked, with no scope, sensitivity or person", async () => {
    await harness.send(HELD_ASIDE, "HELD-Q-2", "bytes", { "srih-held-reason": "malformed", "srih-original-message-id": "MSG-ORIGINAL" });
    const view = harness.mock.statusView(harness.runId);
    expect(view.marker).toBe("SIMULATED DATA");
    expect(view.entities.find((entity) => entity.entity === "srih-held-aside")?.messages).toEqual([{ messageId: "HELD-Q-2", heldAsideReason: "malformed" }]);
    expect(view.entities.find((entity) => entity.entity === "srih-hub-events")?.messages[0]).toEqual({ messageId: "MSG-0001", eventKind: seed.records[0].mockSeedForm.body?.eventKind });
    expect(harness.mock.statusView(harness.runId).marker).toBe("SIMULATED DATA");
    expect(statusText()).not.toMatch(/scope|sensitivity|responsiblePerson|permittedViewers|hub-wide/);
  });
});

describe("t_mck_06 and t_mck_07 fault modes switched through mock control", () => {
  /** The scenario engine's call: F-002's mock-control server over the same run manager. */
  async function switchFault(faultMode: string): Promise<void> {
    const control = createMockControlServer({ manager: harness.manager });
    await new Promise<void>((done) => control.listen(0, "127.0.0.1", done));
    const { port } = control.address() as { port: number };
    const reply = await fetch(`http://127.0.0.1:${port}/v1/mock-runs/${harness.runId}/fault`, {
      method: "PUT",
      headers: { authorization: `Bearer ${harness.runCredential}`, "content-type": "application/json" },
      body: JSON.stringify({ mode: faultMode }),
    });
    control.closeAllConnections();
    control.close();
    expect(reply.status).toBeLessThan(300);
  }
  const peek = () => harness.call("POST", `${QUEUE}/messages/head`);
  const workflow = () => harness.call("POST", WORKFLOW, { headers: { "content-type": "application/json", "x-ms-client-tracking-id": "MSG-T-11" }, body: "{}" });

  it("down answers 503 on every call until switched off", async () => {
    await switchFault("down");
    for (const reply of [await peek(), await peek(), await workflow(), await harness.send(QUEUE, "MSG-T-12", sampleBody())]) expect(reply.status).toBe(503);
    await switchFault("none");
    expect((await peek()).status).toBe(201);
  });

  it("throttled answers 429 with Retry-After 30 until switched off", async () => {
    await switchFault("throttled");
    for (const reply of [await peek(), await peek(), await workflow()]) {
      expect(reply.status).toBe(429);
      expect(reply.headers["retry-after"]).toBe("30");
    }
    await switchFault("none");
    expect((await peek()).status).toBe(201);
  });

  it("bad_data gives unreadable lock properties, locks nothing, and a workflow reply with no run reference", async () => {
    const before = statusText();
    await switchFault("bad_data");
    for (const reply of [await peek(), await peek()]) {
      expect(reply.status).toBe(201);
      expect(() => reply.properties()).toThrow();
    }
    const accepted = await workflow();
    expect(accepted.status).toBe(202);
    expect(accepted.headers["x-ms-workflow-run-id"]).toBeUndefined();
    await switchFault("none");
    expect(statusText()).toBe(before);
    expect((await peek()).properties().DeliveryCount).toBe(1);
  });

  it("duplicate gives each delivered message one second stored copy, and none to the copy", async () => {
    harness.mock.emptyRun(harness.runId);
    await harness.send(QUEUE, "MSG-T-13", sampleBody());
    await switchFault("duplicate");
    const delivered = await drain(QUEUE);
    expect(delivered.map((message) => message.id)).toEqual(["MSG-T-13", "MSG-T-13"]);
    expect(delivered[1].sequenceNumber).not.toBe(delivered[0].sequenceNumber);
  });

  it("slow stores the send at once and answers late", async () => {
    harness.mock.emptyRun(harness.runId);
    await switchFault("slow");
    const startedAt = Date.now();
    let answered = false;
    const sending = harness.send(QUEUE, "MSG-T-14", sampleBody()).then((reply) => { answered = true; return reply; });
    await expect.poll(() => idsIn("srih-hub-events")).toEqual(["MSG-T-14"]);
    expect(answered).toBe(false);
    expect((await sending).status).toBe(201);
    expect(Date.now() - startedAt).toBeGreaterThanOrEqual(300);
  });
});
