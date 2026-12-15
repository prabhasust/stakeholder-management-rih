// The messaging mock's message rules on their own (F-040 data-model section 9: MSG-02 to MSG-07 and MSG-10), with an
// injected clock, so lock expiry and the detection window need no waiting.
import "../support/offline-setup";
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_MAXIMUM_DELIVERIES, MessagingEntities, type MaximumDeliveries } from "../../mocks/azure-integration/entities";
import { peekLock, removeLocked, sendMessage, unlockLocked } from "../../mocks/azure-integration/rules";
import { createMessagingMock } from "../../mocks/azure-integration/server";
import { MockRunManager } from "../../mocks/shared/run-manager";

let clock = Date.parse("2026-12-01T00:00:00Z");
const entitiesWith = (maximum: Partial<MaximumDeliveries> = {}) => new MessagingEntities({ ...DEFAULT_MAXIMUM_DELIVERIES, ...maximum }, () => new Date(clock));
const message = (messageId: string | undefined) => ({ messageId, body: Buffer.from("{}"), contentType: "application/json" });

describe("msg_02 duplicate detection", () => {
  it("keeps one copy inside ten minutes for each entity, and a second after the window", () => {
    const entities = entitiesWith();
    expect(sendMessage(entities, "queue", message("MSG-A"))).toBe("stored");
    expect(sendMessage(entities, "queue", message("MSG-A"))).toBe("duplicate");
    expect(sendMessage(entities, "topic", message("MSG-A"))).toBe("stored");
    clock += 10 * 60_000;
    expect(sendMessage(entities, "queue", message("MSG-A"))).toBe("stored");
    expect(entities.stores.queue.map((stored) => stored.sequenceNumber)).toEqual([1, 2]);
  });
});

describe("msg_03 to msg_05 locks", () => {
  it("locks the oldest available message and never gives a locked one again", () => {
    const entities = entitiesWith();
    sendMessage(entities, "queue", message("MSG-A"));
    sendMessage(entities, "queue", message("MSG-B"));
    expect(peekLock(entities, "queue")?.messageId).toBe("MSG-A");
    expect(peekLock(entities, "queue")?.messageId).toBe("MSG-B");
    expect(peekLock(entities, "queue")).toBeUndefined();
  });

  it("gives an expired lock's message again, one delivery higher, and the old lock is lost", () => {
    const entities = entitiesWith();
    sendMessage(entities, "queue", message("MSG-A"));
    const first = peekLock(entities, "queue");
    const token = first?.lock?.token as string;
    clock += 60_000;
    expect(removeLocked(entities, "queue", "MSG-A", token)).toBe("lock_lost");
    expect(peekLock(entities, "queue")).toMatchObject({ messageId: "MSG-A", deliveryCount: 2 });
    expect(unlockLocked(entities, "queue", "MSG-A", token)).toBe("lock_lost");
  });

  it("settles a message with no id by its sequence number", () => {
    const entities = entitiesWith();
    sendMessage(entities, "queue", message(undefined));
    const locked = peekLock(entities, "queue");
    expect(removeLocked(entities, "queue", "1", locked?.lock?.token as string)).toBe("removed");
    expect(entities.stores.queue).toEqual([]);
  });

  it("dead-letters at the maximum set when the mock was made, for the queue, the subscription and the held-aside queue", () => {
    const entities = entitiesWith({ queue: 2, subscription: 2, heldAsideQueue: 2 });
    sendMessage(entities, "queue", message("MSG-Q"));
    sendMessage(entities, "topic", message("MSG-S"));
    sendMessage(entities, "held_aside_queue", message("HELD-Q-1"));
    const places = [["queue", "queue_dead_letter"], ["subscription", "subscription_dead_letter"], ["held_aside_queue", "held_aside_dead_letter"]] as const;
    for (const [store, deadLetter] of places) {
      for (let delivery = 1; delivery <= 2; delivery += 1) {
        expect(entities.stores[deadLetter]).toEqual([]);
        const locked = peekLock(entities, store);
        unlockLocked(entities, store, locked?.messageId as string, locked?.lock?.token as string);
      }
      expect(entities.stores[store]).toEqual([]);
      expect(entities.stores[deadLetter][0]).toMatchObject({ deadLetterReason: "MaxDeliveryCountExceeded", deliveryCount: 2 });
    }
  });
});

describe("t_mck_08 msg_10 a seed the mock refuses", () => {
  /** A copy of the seeds folder with the messaging seed changed. */
  function seedsFolderWith(change: (seed: { packVersion: string; records: Array<Record<string, unknown>> }) => void): string {
    const folder = mkdtempSync(join(tmpdir(), "con22-seeds-"));
    cpSync("data/synthetic/seeds/sys-020.json", join(folder, "sys-020.json"));
    const seed = JSON.parse(readFileSync(join(folder, "sys-020.json"), "utf8"));
    change(seed);
    writeFileSync(join(folder, "sys-020.json"), JSON.stringify(seed));
    return folder;
  }
  const start = (seedsFolder?: string) =>
    createMessagingMock({ manager: new MockRunManager(), trust: () => ({ issuer: "", tenantId: "", publicKeys: new Map() }), seedsFolder }).createRun();

  it("accepts the seed as generated", () => {
    expect(start(seedsFolderWith(() => undefined)).runId).toBeTruthy();
  });

  it("refuses another pack version", () => {
    expect(() => start(seedsFolderWith((seed) => { seed.packVersion = "0.0.1"; }))).toThrow("pack version");
  });

  it.each([
    ["a ring-fenced item", (record: Record<string, unknown>) => { record.scope = "network"; }],
    ["a restricted item", (record: Record<string, unknown>) => { record.sensitivity = "restricted"; }],
    ["an extra title", (record: Record<string, unknown>) => { record.title = "SIMULATED DATA title"; }],
  ])("refuses %s", (_name, change) => {
    expect(() => start(seedsFolderWith((seed) => change(seed.records[0])))).toThrow("does not fit its schema");
  });

  it("refuses a seed holding only the two fixtures", () => {
    expect(() => start(seedsFolderWith((seed) => { seed.records = seed.records.slice(-2); }))).toThrow("does not fit its schema");
  });
});
