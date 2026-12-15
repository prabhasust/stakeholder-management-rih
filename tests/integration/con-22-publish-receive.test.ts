// Publish and receive against the messaging mock (F-040 Story 1; FR-003, FR-006, FR-007, FR-012).
// Tests: T-PUB-01, T-PUB-02, T-REC-01 to T-REC-03, T-DCF-04, T-RID-01.
import "../support/offline-setup";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import type { HubEventMessage, MessagingPort, ReceiveSource } from "../../connectors/azure-integration/port";
import { startMessagingHarness, type MessagingHarness } from "../helpers/con-22-harness";
import { connectorFor, connectorWithDiagnostics, failureOf, hubMessage, valueOf } from "../helpers/con-22-connector";

let clockOffset = 0;
let harness: MessagingHarness;
beforeAll(async () => { harness = await startMessagingHarness({ now: () => new Date(Date.now() + clockOffset) }); }, 60_000);
afterEach(() => { clockOffset = 0; harness.mock.resetRun(harness.runId); });
afterAll(async () => { await harness?.close(); });

/** Past every lock, so anything still stored can be delivered again. */
const letLocksExpire = () => { clockOffset += 120_000; };
const receiveAll = async (connector: MessagingPort, from: ReceiveSource) => valueOf(await connector.receive({ from, maxMessages: 32 }));
const idsOf = (messages: Array<{ message: HubEventMessage }>) => messages.map((received) => received.message.messageId);
const log = () => harness.mock.requestLog(harness.runId);
const storedCount = (entity: string) => harness.mock.statusView(harness.runId).entities.find((entry) => entry.entity === entity)?.count;
const oddAndEven = (remainder: number) => Array.from({ length: 18 }, (_, index) => index + 1)
  .filter((number) => number % 2 === remainder).map((number) => `MSG-${String(number).padStart(4, "0")}`);

describe("t_rec_01 and t_rec_02 the seeded messages", () => {
  it("gives each of the 18 once, nine from the queue and nine from the subscription", async () => {
    const connector = connectorFor(harness);
    const queue = await receiveAll(connector, "queue");
    const subscription = await receiveAll(connector, "subscription");
    expect(idsOf(queue.messages)).toEqual(oddAndEven(1));
    expect(idsOf(subscription.messages)).toEqual(oddAndEven(0));
    expect(queue.invalidReplies + subscription.invalidReplies).toBe(0);
  });

  it("never gives a message again once it is settled done", async () => {
    const connector = connectorFor(harness);
    for (const from of ["queue", "subscription"] as const) {
      for (const received of (await receiveAll(connector, from)).messages) {
        expect(valueOf(await connector.settle({ ...received, messageId: received.message.messageId, settlement: "done" })))
          .toEqual({ messageId: received.message.messageId, settlement: "done" });
      }
    }
    letLocksExpire();
    expect((await receiveAll(connector, "queue")).messages).toEqual([]);
    expect((await receiveAll(connector, "subscription")).messages).toEqual([]);
  });
});

describe("t_pub_01 and t_pub_02 publishing into an empty run", () => {
  it.each([
    ["publishToQueue", "queue", "srih-hub-events"],
    ["publishToTopic", "subscription", "srih-hub-events-topic/subscriptions/srih-hub-events-sub"],
  ] as const)("%s stores each seeded message, which is then received once with the same six fields", async (publish, from, entity) => {
    const connector = connectorFor(harness);
    const seeded = (await receiveAll(connector, from)).messages.map((received) => received.message);
    expect(seeded).toHaveLength(9);
    harness.mock.emptyRun(harness.runId);
    // Reading the seed moved its malformed message aside, which is a send of its own.
    const before = log().length;

    for (const [index, message] of seeded.entries()) {
      expect(valueOf(await connector[publish]({ message }))).toEqual({ messageId: message.messageId, outcome: "published" });
      expect(storedCount(entity)).toBe(index + 1);
    }
    expect(log().slice(before).filter((entry) => entry.operationId === "sendMessage").map((entry) => entry.outcome)).toEqual(Array(9).fill("stored"));
    expect((await receiveAll(connector, from)).messages.map((received) => received.message)).toEqual(seeded);
  });
});

describe("t_rec_03 an empty queue", () => {
  it("is not an error and costs one call", async () => {
    harness.mock.emptyRun(harness.runId);
    const before = log().length;
    expect(valueOf(await connectorFor(harness).receive({ from: "queue" }))).toEqual({ messages: [], duplicates: [], malformed: [], invalidReplies: 0 });
    expect(log().length - before).toBe(1);
  });
});

describe("t_dcf_04 fields that are not part of the message", () => {
  const planted = { restrictedNote: "planted-restricted-value", opinion: "planted-opinion-value", healthDetail: "planted-prohibited-value" };

  it("never arrive; their names are written and their values are not", async () => {
    harness.mock.emptyRun(harness.runId);
    const { connector, diagnostics } = connectorWithDiagnostics(harness);
    valueOf(await connector.publishToQueue({ message: { ...hubMessage(), ...planted } }));
    expect(log().at(-1)?.fields.map((field) => field.name)).toEqual(["messageId", "eventKind", "recordId", "eventTime", "scope", "sensitivity"]);
    expect(diagnostics[0].omittedFieldNames).toEqual(Object.keys(planted));
    expect(JSON.stringify([diagnostics, log()])).not.toContain("planted-");
    const [received] = (await receiveAll(connector, "queue")).messages;
    expect(Object.keys(received.message)).toHaveLength(6);
  });

  it("refuses the whole message when a field of it is not approved", async () => {
    const connector = connectorFor(harness, { testOnlyApprovedClasses: ["general-personal"] });
    const before = log().length;
    expect(failureOf(await connector.publishToQueue({ message: hubMessage() }))).toBe("forbidden required_field_not_approved: messageId");
    expect(log()).toHaveLength(before);
  });
});

describe("t_rid_01 the caller's request id", () => {
  it("is on every call, with field names and no value", async () => {
    harness.mock.emptyRun(harness.runId);
    const before = log().length;
    const connector = connectorFor(harness);
    const requestId = "22222222-2222-4222-8222-222222222222";
    const message = hubMessage({ recordId: "VALUE-NOT-TO-LOG" });
    expect((await connector.publishToQueue({ message, requestId })).requestId).toBe(requestId);
    const [received] = valueOf(await connector.receive({ from: "queue", requestId })).messages;
    await connector.settle({ ...received, messageId: message.messageId, settlement: "done", requestId });

    const calls = log().slice(before);
    expect(calls.length).toBeGreaterThanOrEqual(4);
    expect(new Set(calls.map((entry) => entry.requestId))).toEqual(new Set([requestId]));
    expect(JSON.stringify(calls)).not.toContain("VALUE-NOT-TO-LOG");
    expect(JSON.stringify(calls)).not.toContain(received.lockToken);
  });
});
