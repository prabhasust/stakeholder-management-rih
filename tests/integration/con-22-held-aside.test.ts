// Messages that cannot be processed are held aside and never lost (F-040 Story 2; FR-004, FR-007, NFR-AVL-11).
// Tests: T-MAL-01, T-MAL-02, T-HELD-01, T-HELD-02, and what a listing does when it cannot finish.
import "../support/offline-setup";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import type { MessagingPort, ReceivedMessage } from "../../connectors/azure-integration/port";
import { QUEUE, HELD_ASIDE, sampleBody, startMessagingHarness, type MessagingHarness } from "../helpers/con-22-harness";
import { connectorFor, hubMessage, valueOf, type ConnectorOverrides } from "../helpers/con-22-connector";

let clockOffset = 0;
let harness: MessagingHarness;
let smallLimits: MessagingHarness;
beforeAll(async () => {
  const now = () => new Date(Date.now() + clockOffset);
  harness = await startMessagingHarness({ now });
  smallLimits = await startMessagingHarness({ now, maximumDeliveries: { queue: 1, heldAsideQueue: 3 } });
}, 60_000);
afterEach(() => { clockOffset = 0; harness.mock.resetRun(harness.runId); smallLimits.mock.resetRun(smallLimits.runId); });
afterAll(async () => { await harness?.close(); await smallLimits?.close(); });

const log = (on = harness) => on.mock.requestLog(on.runId);
const receive = async (connector: MessagingPort, maxMessages = 32) => valueOf(await connector.receive({ from: "queue", maxMessages }));
const list = async (connector: MessagingPort, maxItems?: number) => valueOf(await connector.listHeldAside({ maxItems }));
const has = (messages: ReceivedMessage[], messageId: string) => messages.filter((received) => received.message.messageId === messageId).length;
/** The same id may be sent again only after the service has forgotten it. */
const letTheServiceForgetSentIds = () => { clockOffset += 11 * 60_000; };

describe("t_mal_01 a malformed message while general is approved", () => {
  it("is moved to the held-aside queue under HELD-Q-n and the receive goes on", async () => {
    const connector = connectorFor(harness);
    const outcome = await receive(connector);
    expect(outcome.malformed).toEqual([{ messageId: "MSG-FAULT-MALFORMED", source: "queue", sequenceNumber: expect.any(Number), heldAside: true }]);
    expect(has(outcome.messages, "MSG-0003")).toBe(1);
    expect(outcome.messages.map((received) => received.message.messageId)).not.toContain("MSG-FAULT-MALFORMED");

    const forward = log().findIndex((entry) => entry.operationId === "sendMessage");
    expect(log()[forward]).toMatchObject({ entity: "srih-held-aside", messageId: `HELD-Q-${outcome.malformed[0].sequenceNumber}`, outcome: "stored" });
    expect(log().slice(forward).find((entry) => entry.operationId === "deleteLockedMessage")).toMatchObject({ messageId: "MSG-FAULT-MALFORMED", outcome: "removed" });
    expect((await list(connector)).items).toEqual([{ messageId: "MSG-FAULT-MALFORMED", reason: "malformed", heldFrom: "held_aside_queue" }]);
  });

  it("is given back after the receive, not deleted, when the forward fails", async () => {
    harness.mock.forceReply(harness.runId, { operationId: "sendMessage", status: 503, times: 3 });
    const outcome = await receive(connectorFor(harness));
    expect(outcome.malformed).toMatchObject([{ messageId: "MSG-FAULT-MALFORMED", heldAside: false }]);
    const settlements = log().filter((entry) => entry.messageId === "MSG-FAULT-MALFORMED" && entry.operationId !== "peekLockFromQueue");
    expect(settlements.map((entry) => entry.operationId)).toEqual(["unlockMessage"]);
    expect(log().at(-1)?.operationId).toBe("unlockMessage");
  });

  it("keeps two with one foreign id apart, names one with no id, and treats a foreign id on a good body as malformed", async () => {
    harness.mock.emptyRun(harness.runId);
    await harness.send(QUEUE, "order-17", "not a message");
    letTheServiceForgetSentIds();
    await harness.send(QUEUE, "order-17", "not a message either");
    await harness.send(QUEUE, undefined, "nor this");
    await harness.send(QUEUE, "order-18", sampleBody());
    const connector = connectorFor(harness);
    const outcome = await receive(connector);
    expect(outcome.messages).toEqual([]);
    expect(outcome.duplicates).toEqual([]);
    expect(outcome.malformed.map((report) => report.heldAside)).toEqual([true, true, true, true]);
    const ids = ["order-17", "order-17", `HELD-Q-${outcome.malformed[2].sequenceNumber}`, "order-18"];
    expect(outcome.malformed.map((report) => report.messageId)).toEqual(ids);
    expect((await list(connector)).items.map((item) => item.messageId)).toEqual(ids);
  });
});

describe("t_mal_02 a malformed message with the catalogue as it stands", () => {
  it.each([["no class approved", undefined], ["another class approved", ["general-personal"]]])(
    "with %s is never sent anywhere, and the service holds it aside after ten deliveries", async (_name, classes) => {
      const connector = connectorFor(harness, { testOnlyApprovedClasses: classes });
      const first = await receive(connector);
      expect(first.malformed).toMatchObject([{ messageId: "MSG-FAULT-MALFORMED", heldAside: false }]);
      expect(has(first.messages, "MSG-0003")).toBe(1);
      for (let call = 2; call <= 10; call += 1) expect((await receive(connector)).malformed).toHaveLength(1);
      expect((await receive(connector)).malformed).toEqual([]);
      expect(log().filter((entry) => entry.operationId === "sendMessage")).toEqual([]);
      expect((await list(connector)).items).toEqual([{ messageId: "MSG-FAULT-MALFORMED", reason: "too_many_deliveries", heldFrom: "queue" }]);
    });
});

describe("t_held_01 a message given back too often", () => {
  it("is not delivered again and is listed", async () => {
    const connector = connectorFor(harness);
    harness.mock.emptyRun(harness.runId);
    const message = hubMessage({ messageId: "MSG-0003" });
    valueOf(await connector.publishToQueue({ message }));
    for (let delivery = 1; delivery <= 10; delivery += 1) {
      const [received] = (await receive(connector)).messages;
      valueOf(await connector.settle({ ...received, messageId: "MSG-0003", settlement: "give_back" }));
    }
    expect((await receive(connector)).messages).toEqual([]);
    expect((await list(connector)).items).toEqual([{ messageId: "MSG-0003", reason: "too_many_deliveries", heldFrom: "queue" }]);
  });
});

describe("t_held_02 listing takes nothing away", () => {
  /** Two malformed messages in the held-aside queue and one given-back message in the queue's dead letters. */
  async function threeHeldAside(overrides: ConnectorOverrides = {}) {
    const connector = connectorFor(smallLimits, overrides);
    smallLimits.mock.emptyRun(smallLimits.runId);
    await smallLimits.send(QUEUE, "order-1", "not a message");
    await smallLimits.send(QUEUE, "order-2", "not a message");
    valueOf(await connector.publishToQueue({ message: hubMessage({ messageId: "MSG-GIVEN-BACK" }) }));
    const [received] = (await receive(connector)).messages;
    valueOf(await connector.settle({ ...received, messageId: "MSG-GIVEN-BACK", settlement: "give_back" }));
    return connector;
  }
  const three = [
    { messageId: "MSG-GIVEN-BACK", reason: "too_many_deliveries", heldFrom: "queue" },
    { messageId: "order-1", reason: "malformed", heldFrom: "held_aside_queue" },
    { messageId: "order-2", reason: "malformed", heldFrom: "held_aside_queue" },
  ];

  it("returns the same three twelve times, locking all before unlocking any, with no delete and no send", async () => {
    const connector = await threeHeldAside();
    const before = log(smallLimits).length;
    await list(connector);
    const calls = log(smallLimits).slice(before).map((entry) => entry.operationId);
    const lastLock = calls.map((name) => name.startsWith("peekLock")).lastIndexOf(true);
    expect(calls.findIndex((name) => name.startsWith("unlock"))).toBeGreaterThan(lastLock);
    expect(calls.filter((name) => name.startsWith("unlock"))).toHaveLength(3);
    expect(calls.filter((name) => name.startsWith("delete") || name === "sendMessage")).toEqual([]);
    // After three listings the held-aside queue's own limit moves its two items to its dead letters.
    for (let listing = 2; listing <= 12; listing += 1) {
      expect(await list(connector)).toEqual({ items: three, truncated: false, unlisted: 0 });
    }
  // Twelve listings are over a hundred calls, held to 20 a second by the connector's own limit.
  }, 30_000);

  it("stops at maxItems and says there may be more", async () => {
    const connector = await threeHeldAside();
    expect(await list(connector, 2)).toEqual({ items: three.slice(0, 2), truncated: true, unlisted: 0 });
  });

  it("counts an item with no reason it knows instead of inventing one", async () => {
    const connector = await threeHeldAside();
    await smallLimits.send(HELD_ASIDE, "HELD-Q-999", "put here by something else");
    expect(await list(connector)).toEqual({ items: three, truncated: false, unlisted: 1 });
  });

  it("puts the caller's request id on every lock, unlock, forward and delete", async () => {
    const requestId = "44444444-4444-4444-8444-444444444444";
    const connector = await threeHeldAside();
    await smallLimits.send(QUEUE, "order-3", "not a message");
    const before = log(smallLimits).length;
    valueOf(await connector.receive({ from: "queue", requestId }));
    valueOf(await connector.listHeldAside({ requestId }));
    const calls = log(smallLimits).slice(before);
    expect(calls.map((entry) => entry.operationId)).toEqual(expect.arrayContaining(["sendMessage", "deleteLockedMessage", "unlockMessage"]));
    expect(new Set(calls.map((entry) => entry.requestId))).toEqual(new Set([requestId]));
  });

  it("gives what it has when a later lock fails, and still gives the locks back", async () => {
    const connector = await threeHeldAside();
    smallLimits.mock.forceReply(smallLimits.runId, { operationId: "peekLockFromSubscriptionDeadLetter", status: 503, times: 3 });
    const before = log(smallLimits).length;
    expect(await list(connector)).toEqual({ items: three.slice(0, 1), truncated: false, unlisted: 0, interruptedBy: { category: "unavailable" } });
    expect(log(smallLimits).slice(before).at(-1)?.operationId).toBe("unlockDeadLetterMessage");
  });

  it("takes no new lock once the call budget has passed", async () => {
    await threeHeldAside();
    const before = log(smallLimits).length;
    const locks = () => log(smallLimits).slice(before).filter((entry) => entry.operationId.startsWith("peekLock")).length;
    const connector = connectorFor(smallLimits, { now: () => Date.now() + (locks() > 0 ? 20_000 : 0) });
    expect(await list(connector)).toEqual({ items: three.slice(0, 1), truncated: true, unlisted: 0 });
    expect(locks()).toBe(1);
    expect(log(smallLimits).at(-1)?.operationId).toBe("unlockDeadLetterMessage");
  });
});
