// The connector against the answer key (F-040 FR-028, FR-003, FR-004; US5). Tests: T-REC-01, T-REC-02, T-DUP-01, T-HELD-01,
// T-MAL-01, T-MAL-02. Each one reads the expected result of its items from the key and asserts the behaviour that result
// names, so a changed key row fails the test. The connector and the mock never read the key (T-KEY-02).
import "../support/offline-setup";
import { copyFileSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { MessagingPort, ReceivedMessage } from "../../connectors/azure-integration/port";
import { startMessagingHarness, type MessagingHarness } from "../helpers/con-22-harness";
import { connectorFor, hubMessage, valueOf } from "../helpers/con-22-connector";
import { ANSWER_KEY_PATH, expectedResult, itemsFor } from "../helpers/con-22-answer-key";

let clockOffset = 0;
let harness: MessagingHarness;
beforeAll(async () => { harness = await startMessagingHarness({ now: () => new Date(Date.now() + clockOffset) }); }, 60_000);
afterAll(async () => { await harness?.close(); });

/** The id a fixture's message carries on the service; the key names the fixture, the service the message. */
const MESSAGE_OF_FIXTURE: Record<string, string> = { "FAULT-SYS-020-DUPLICATE": "MSG-0001", "FAULT-SYS-020-MALFORMED": "MSG-FAULT-MALFORMED" };
const messageIdOf = (itemId: string) => MESSAGE_OF_FIXTURE[itemId] ?? itemId;

const receive = async (connector: MessagingPort, from: "queue" | "subscription" = "queue") =>
  valueOf(await connector.receive({ from, maxMessages: 32 }));
const countOf = (messages: ReceivedMessage[], messageId: string) => messages.filter((received) => received.message.messageId === messageId).length;
const log = () => harness.mock.requestLog(harness.runId);

/** A fresh seeded run for each check, so one item's check never leaves anything for the next. */
function freshRun() {
  clockOffset = 0;
  harness.mock.resetRun(harness.runId);
}

/** What each result in the key means as behaviour. A result named in the key and not here fails, so no row is skipped. */
const BEHAVIOURS: Record<string, (itemId: string) => Promise<void>> = {
  async received_once(itemId) {
    const connector = connectorFor(harness);
    const queue = await receive(connector, "queue");
    const subscription = await receive(connector, "subscription");
    expect(countOf([...queue.messages, ...subscription.messages], messageIdOf(itemId)), itemId).toBe(1);
  },

  async not_received_again_after_done(itemId) {
    const connector = connectorFor(harness);
    const first = await receive(connector, "queue");
    const mine = first.messages.find((received) => received.message.messageId === messageIdOf(itemId));
    expect(mine, `${itemId} on the queue`).toBeDefined();
    valueOf(await connector.settle({ ...(mine as ReceivedMessage), messageId: messageIdOf(itemId), settlement: "done" }));
    clockOffset += 120_000;
    expect(countOf((await receive(connector, "queue")).messages, messageIdOf(itemId)), itemId).toBe(0);
  },

  async given_once_second_reported_duplicate(itemId) {
    const outcome = await receive(connectorFor(harness));
    expect(countOf(outcome.messages, messageIdOf(itemId)), itemId).toBe(1);
    expect(outcome.duplicates).toMatchObject([{ messageId: messageIdOf(itemId), removed: true }]);
  },

  async held_aside_too_many_deliveries(itemId) {
    const connector = connectorFor(harness);
    harness.mock.emptyRun(harness.runId);
    valueOf(await connector.publishToQueue({ message: hubMessage({ messageId: messageIdOf(itemId) }) }));
    for (let delivery = 1; delivery <= 10; delivery += 1) {
      const [received] = (await receive(connector)).messages;
      valueOf(await connector.settle({ ...received, messageId: messageIdOf(itemId), settlement: "give_back" }));
    }
    expect((await receive(connector)).messages).toEqual([]);
    expect(valueOf(await connector.listHeldAside({})).items).toEqual([{ messageId: messageIdOf(itemId), reason: "too_many_deliveries", heldFrom: "queue" }]);
  },

  async rejected_bad_data_held_aside_malformed_connector_continues(itemId) {
    const outcome = await receive(connectorFor(harness));
    expect(outcome.malformed).toMatchObject([{ messageId: messageIdOf(itemId), heldAside: true }]);
    expect(outcome.messages.length, "the receive goes on past the malformed message").toBeGreaterThan(0);
    expect(log().some((entry) => entry.operationId === "sendMessage" && entry.entity === "srih-held-aside")).toBe(true);
  },

  async rejected_bad_data_given_back_not_moved(itemId) {
    const outcome = await receive(connectorFor(harness, { testOnlyApprovedClasses: undefined }));
    expect(outcome.malformed).toMatchObject([{ messageId: messageIdOf(itemId), heldAside: false }]);
    expect(log().filter((entry) => entry.operationId === "sendMessage")).toEqual([]);
  },
};

/** Runs the behaviour the key names for one item under one test, on a fresh run. */
async function checkAgainstKey(testId: string, itemId: string, keyPath: string = ANSWER_KEY_PATH): Promise<void> {
  const expected = expectedResult(itemId, testId, keyPath);
  const behaviour = BEHAVIOURS[expected];
  if (!behaviour) throw new Error(`${itemId} ${testId}: the key says "${expected}", which no test knows how to check`);
  freshRun();
  await behaviour(itemId);
}

describe.each(["T-REC-01", "T-REC-02", "T-DUP-01", "T-HELD-01", "T-MAL-01", "T-MAL-02"])("%s against the answer key", (testId) => {
  const items = itemsFor(testId);

  it("has at least one item in the key", () => {
    expect(items.length).toBeGreaterThan(0);
  });

  it.each(items)("holds for %s", async (itemId) => {
    await checkAgainstKey(testId, itemId);
  });
});

describe("the comparison fails when the key changes (a temporary copy; the real key is never written)", () => {
  /** A copy of the key with one item's result for one test replaced. */
  function keyWith(itemId: string, testId: string, expected: string): string {
    const folder = mkdtempSync(join(tmpdir(), "con-22-key-"));
    const copy = join(folder, "answer-key.json");
    copyFileSync(ANSWER_KEY_PATH, copy);
    const entries = JSON.parse(readFileSync(copy, "utf8")) as Array<{ itemId: string; expectedConnectorResults?: Array<{ test: string; expected: string }> }>;
    const row = entries.find((entry) => entry.itemId === itemId)?.expectedConnectorResults?.find((result) => result.test === testId);
    if (!row) throw new Error(`no row for ${itemId} ${testId}`);
    row.expected = expected;
    writeFileSync(copy, JSON.stringify(entries));
    return copy;
  }

  it.each([
    // Each replacement names a result the seeded data contradicts, so the behaviour it names cannot hold.
    ["T-REC-01", "MSG-0001", "rejected_bad_data_held_aside_malformed_connector_continues"],
    ["T-REC-02", "MSG-0001", "rejected_bad_data_given_back_not_moved"],
    ["T-DUP-01", "FAULT-SYS-020-DUPLICATE", "received_once_but_never_settled"],
    ["T-HELD-01", "MSG-0003", "rejected_bad_data_given_back_not_moved"],
    ["T-MAL-01", "FAULT-SYS-020-MALFORMED", "received_once"],
    ["T-MAL-02", "FAULT-SYS-020-MALFORMED", "received_once"],
  ])("%s for %s fails when the key says %s", async (testId, itemId, changed) => {
    await expect(checkAgainstKey(testId, itemId, keyWith(itemId, testId, changed))).rejects.toThrow();
  });
});
