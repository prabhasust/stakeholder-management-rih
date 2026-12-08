// Behaviour when the service is slow, throttling, down, refusing or sending bad data (F-040 Story 2; FR-005, FR-016,
// NFR-002). Tests: T-FLT-01 to T-FLT-06, T-REC-04, T-LIM-01 (integration half), and the input limits.
import "../support/offline-setup";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import type { MessagingPort } from "../../connectors/azure-integration/port";
import { startMessagingHarness, type MessagingHarness } from "../helpers/con-22-harness";
import { connectorFor, failureOf, hubMessage, valueOf } from "../helpers/con-22-connector";

let harness: MessagingHarness;
beforeAll(async () => { harness = await startMessagingHarness({ slowDelayMilliseconds: 4000 }); }, 60_000);
afterEach(() => { harness.manager.setFault(harness.runId, "none"); harness.mock.resetRun(harness.runId); });
afterAll(async () => { await harness?.close(); });

const log = () => harness.mock.requestLog(harness.runId);
const calls = (operationId: string) => log().filter((entry) => entry.operationId === operationId);
const queueCopies = (messageId: string) => harness.mock.statusView(harness.runId).entities
  .find((entry) => entry.entity === "srih-hub-events")?.messages.filter((message) => message.messageId === messageId).length;
const publish = (connector: MessagingPort, message = hubMessage()) => connector.publishToQueue({ message });

/** After a fault, an unrelated publish makes exactly its own call: nothing was kept to send later (CF-04). */
async function expectNothingKept(connector: MessagingPort) {
  harness.manager.setFault(harness.runId, "none");
  const before = log().length;
  const message = hubMessage();
  valueOf(await publish(connector, message));
  expect(log().slice(before).map((entry) => entry.messageId)).toEqual([message.messageId]);
}

describe("t_flt_01 slow", () => {
  it("ends timeout, outcome unknown, and publishing again leaves one copy", async () => {
    harness.mock.emptyRun(harness.runId);
    const connector = connectorFor(harness);
    const message = hubMessage();
    harness.manager.setFault(harness.runId, "slow");
    const result = await publish(connector, message);
    expect(failureOf(result)).toBe("timeout outcome_unknown");
    expect(calls("sendMessage")).toHaveLength(3);
    harness.manager.setFault(harness.runId, "none");
    valueOf(await publish(connector, message));
    expect(queueCopies(message.messageId)).toBe(1);
    await expectNothingKept(connector);
  }, 30_000);
});

describe("t_flt_02 and t_flt_03 throttled and down", () => {
  it("throttled ends at once with the wait the service asked for", async () => {
    const connector = connectorFor(harness);
    harness.manager.setFault(harness.runId, "throttled");
    const result = await publish(connector);
    expect(result).toMatchObject({ status: "failure", error: { category: "throttled", retryAfterMilliseconds: 30_000 } });
    expect(log()).toHaveLength(1);
    await expectNothingKept(connector);
  });

  it("down opens the breaker after five operations; a success after the open period closes it", async () => {
    const connector = connectorFor(harness, { variables: { CON22_BREAKER_OPEN_MS: "1000", CON22_BACKOFF_MS: "5" } });
    harness.manager.setFault(harness.runId, "down");
    for (let operation = 1; operation <= 5; operation += 1) expect(failureOf(await publish(connector))).toBe("unavailable");
    expect(log()).toHaveLength(15);
    expect(failureOf(await publish(connector))).toBe("unavailable circuit_open");
    expect(log()).toHaveLength(15);
    await new Promise((resolve) => setTimeout(resolve, 1100));
    await expectNothingKept(connector);
  });
});

describe("t_flt_04 refused", () => {
  it.each([[400, "bad_data"], [403, "forbidden"]] as const)("a %i reply is %s after one call", async (status, category) => {
    harness.mock.forceReply(harness.runId, { operationId: "sendMessage", status });
    const connector = connectorFor(harness);
    expect(failureOf(await publish(connector))).toBe(category);
    expect(log()).toHaveLength(1);
    await expectNothingKept(connector);
  });
});

describe("t_flt_05 bad data", () => {
  it("is counted, stops nothing and loses nothing", async () => {
    const connector = connectorFor(harness);
    harness.manager.setFault(harness.runId, "bad_data");
    expect(valueOf(await connector.receive({ from: "queue", maxMessages: 3 }))).toEqual({ messages: [], duplicates: [], malformed: [], invalidReplies: 3 });
    harness.manager.setFault(harness.runId, "none");
    expect(valueOf(await connector.receive({ from: "queue", maxMessages: 1 })).messages[0].message.messageId).toBe("MSG-0001");
  });

  it("ends a listing with nothing as bad_data", async () => {
    harness.manager.setFault(harness.runId, "bad_data");
    expect(failureOf(await connectorFor(harness).listHeldAside())).toBe("bad_data");
  });

  it("a receive takes no new lock once the call budget has passed", async () => {
    const locks = () => calls("peekLockFromQueue").length;
    const connector = connectorFor(harness, { now: () => Date.now() + (locks() > 0 ? 20_000 : 0) });
    expect(valueOf(await connector.receive({ from: "queue" })).messages).toHaveLength(1);
    expect(locks()).toBe(1);
  });
});

describe("t_rec_04 a failure part way through a receive", () => {
  it("gives the first message with its lock, which still settles", async () => {
    const connector = connectorFor(harness, { variables: { CON22_BACKOFF_MS: "5" } });
    harness.mock.forceReply(harness.runId, { operationId: "peekLockFromQueue", status: 503, skip: 1, times: 3 });
    const outcome = valueOf(await connector.receive({ from: "queue" }));
    expect(outcome.messages.map((received) => received.message.messageId)).toEqual(["MSG-0001"]);
    expect(outcome.interruptedBy).toEqual({ category: "unavailable" });
    valueOf(await connector.settle({ ...outcome.messages[0], messageId: "MSG-0001", settlement: "done" }));
  });

  it("is an ordinary failure when nothing had been taken", async () => {
    harness.mock.forceReply(harness.runId, { operationId: "peekLockFromQueue", status: 503, times: 3 });
    const connector = connectorFor(harness, { variables: { CON22_BACKOFF_MS: "5" } });
    expect(failureOf(await connector.receive({ from: "queue" }))).toBe("unavailable");
  });

  it("reports a second copy it could not delete and still returns the first", async () => {
    const connector = connectorFor(harness, { variables: { CON22_BACKOFF_MS: "5" } });
    // The first delete is of the seeded malformed message after it is moved aside; the second copy's is the next.
    harness.mock.forceReply(harness.runId, { operationId: "deleteLockedMessage", status: 503, skip: 1, times: 3 });
    const outcome = valueOf(await connector.receive({ from: "queue", maxMessages: 32 }));
    expect(outcome.duplicates).toMatchObject([{ messageId: "MSG-0001", removed: false }]);
    expect(outcome.messages[0].message.messageId).toBe("MSG-0001");
  });
});

describe("t_lim_01 at the mock", () => {
  it("40 publishes all arrive", async () => {
    harness.mock.emptyRun(harness.runId);
    const connector = connectorFor(harness);
    const results = await Promise.all(Array.from({ length: 40 }, () => publish(connector)));
    expect(results.map((result) => result.status)).toEqual(Array(40).fill("success"));
    expect(calls("sendMessage").filter((entry) => entry.outcome === "stored")).toHaveLength(40);
  });

  it("with a clock that never moves, exactly 20 arrive and 20 end throttled", async () => {
    harness.mock.emptyRun(harness.runId);
    const frozen = Date.now();
    const connector = connectorFor(harness, { now: () => frozen, wait: async () => {} });
    const results = await Promise.all(Array.from({ length: 40 }, () => publish(connector)));
    expect(calls("sendMessage")).toHaveLength(20);
    expect(results.filter((result) => failureOf(result) === "throttled")).toHaveLength(20);
  });
});

describe("input limits and health", () => {
  const ids = Array.from({ length: 1001 }, (_, index) => `MSG-${index}`);

  it.each([
    ["maxMessages 0", (connector: MessagingPort) => connector.receive({ from: "queue", maxMessages: 0 })],
    ["maxMessages 33", (connector: MessagingPort) => connector.receive({ from: "queue", maxMessages: 33 })],
    ["1,001 ids already received", (connector: MessagingPort) => connector.receive({ from: "queue", alreadyReceived: ids })],
    ["1,001 copies in hand", (connector: MessagingPort) => connector.receive({ from: "queue", inHand: ids.map((messageId) => ({ messageId, sequenceNumber: 1 })) })],
    ["maxItems 0", (connector: MessagingPort) => connector.listHeldAside({ maxItems: 0 })],
    ["maxItems 51", (connector: MessagingPort) => connector.listHeldAside({ maxItems: 51 })],
  ])("refuses %s with no call", async (_name, operation) => {
    expect(failureOf(await operation(connectorFor(harness)))).toBe("bad_data");
    expect(log()).toEqual([]);
  });

  it("says the service is not reachable when nothing answers", async () => {
    const connector = connectorFor(harness, { variables: { CON22_SIMULATED_URL: "https://127.0.0.1:1" } });
    expect(valueOf(await connector.health())).toEqual({ reachable: false, mode: "simulated" });
  });
});
