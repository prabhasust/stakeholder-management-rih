// Second copies and redeliveries (F-040 FR-003; DEC-F040-03). Tests: T-DUP-01 to T-DUP-05.
import "../support/offline-setup";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import type { MessagingPort, ReceivedMessage, ReceiveSource } from "../../connectors/azure-integration/port";
import { startMessagingHarness, type MessagingHarness } from "../helpers/con-22-harness";
import { connectorFor, hubMessage, valueOf } from "../helpers/con-22-connector";

let clockOffset = 0;
let harness: MessagingHarness;
beforeAll(async () => { harness = await startMessagingHarness({ now: () => new Date(Date.now() + clockOffset) }); }, 60_000);
afterEach(() => { clockOffset = 0; harness.manager.setFault(harness.runId, "none"); harness.mock.resetRun(harness.runId); });
afterAll(async () => { await harness?.close(); });

const letLocksExpire = () => { clockOffset += 120_000; };
const receive = async (connector: MessagingPort, extra: Partial<Parameters<MessagingPort["receive"]>[0]> = {}) =>
  valueOf(await connector.receive({ from: "queue", maxMessages: 32, ...extra }));
const settle = async (connector: MessagingPort, received: ReceivedMessage, settlement: "done" | "give_back") =>
  valueOf(await connector.settle({ ...received, messageId: received.message.messageId, settlement }));
const times = (messages: ReceivedMessage[], messageId: string) => messages.filter((received) => received.message.messageId === messageId).length;

/** An empty run holding one published message; returns the connector and the message. */
async function oneMessage() {
  harness.mock.emptyRun(harness.runId);
  const connector = connectorFor(harness);
  const message = hubMessage();
  valueOf(await connector.publishToQueue({ message }));
  return { connector, message };
}

describe("t_dup_01 a second copy is given once", () => {
  it("(a) removes the seeded second copy of MSG-0001", async () => {
    const outcome = await receive(connectorFor(harness));
    expect(times(outcome.messages, "MSG-0001")).toBe(1);
    expect(outcome.duplicates).toEqual([{ messageId: "MSG-0001", sequenceNumber: expect.any(Number), removed: true }]);
    expect(outcome.duplicates[0].sequenceNumber).not.toBe(outcome.messages[0].sequenceNumber);
  });

  it("(b) does the same when the service delivers a copy of everything", async () => {
    const { connector, message } = await oneMessage();
    harness.manager.setFault(harness.runId, "duplicate");
    const outcome = await receive(connector);
    expect(times(outcome.messages, message.messageId)).toBe(1);
    expect(outcome.duplicates).toMatchObject([{ messageId: message.messageId, removed: true }]);
  });

  it("(c) keeps one copy of a message published twice", async () => {
    const { connector, message } = await oneMessage();
    valueOf(await connector.publishToQueue({ message }));
    expect(harness.mock.requestLog(harness.runId).slice(-1)[0].outcome).toBe("duplicate");
    expect((await receive(connector)).messages).toHaveLength(1);
  });
});

describe("t_dup_02 and t_dup_03 the first copy is still the caller's", () => {
  it("is gone for good after done", async () => {
    const connector = connectorFor(harness);
    const first = (await receive(connector)).messages.find((received) => received.message.messageId === "MSG-0001") as ReceivedMessage;
    await settle(connector, first, "done");
    letLocksExpire();
    expect(times((await receive(connector)).messages, "MSG-0001")).toBe(0);
  });

  it("comes again after give back", async () => {
    const connector = connectorFor(harness);
    const first = (await receive(connector, { maxMessages: 32 })).messages[0];
    await settle(connector, first, "give_back");
    const again = (await receive(connector)).messages.find((received) => received.message.messageId === "MSG-0001");
    expect(again?.sequenceNumber).toBe(first.sequenceNumber);
  });
});

describe("t_dup_04 and t_dup_05 what the caller says it holds", () => {
  it("delivers a given-back message again when only the finished one is listed", async () => {
    const { connector, message } = await oneMessage();
    const second = hubMessage();
    valueOf(await connector.publishToQueue({ message: second }));
    const [one, two] = (await receive(connector)).messages;
    await settle(connector, one, "done");
    await settle(connector, two, "give_back");
    const outcome = await receive(connector, { alreadyReceived: [message.messageId] });
    expect(outcome.messages.map((received) => received.message.messageId)).toEqual([second.messageId]);
    expect(outcome.duplicates).toEqual([]);
  });

  it("returns a redelivery of the copy in hand and removes only another copy", async () => {
    const { connector, message } = await oneMessage();
    const [held] = (await receive(connector)).messages;
    const inHand = [{ messageId: message.messageId, sequenceNumber: held.sequenceNumber }];
    letLocksExpire();
    const redelivered = await receive(connector, { inHand });
    expect(redelivered.messages.map((received) => received.sequenceNumber)).toEqual([held.sequenceNumber]);
    expect(redelivered.duplicates).toEqual([]);

    letLocksExpire();
    const otherNumber = [{ messageId: message.messageId, sequenceNumber: held.sequenceNumber + 100 }];
    const copy = await receive(connector, { inHand: otherNumber });
    expect(copy.messages).toEqual([]);
    expect(copy.duplicates).toEqual([{ messageId: message.messageId, sequenceNumber: held.sequenceNumber, removed: true }]);
  });

  it("gives one id once from each source, each with its own lists", async () => {
    const { connector, message } = await oneMessage();
    valueOf(await connector.publishToTopic({ message }));
    const sources: ReceiveSource[] = ["queue", "subscription"];
    for (const from of sources) {
      const outcome = await receive(connector, { from });
      expect(outcome.messages.map((received) => `${received.source} ${received.message.messageId}`)).toEqual([`${from} ${message.messageId}`]);
      expect(outcome.duplicates).toEqual([]);
    }
  });
});
