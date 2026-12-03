// The dispatch job with a fake connector: what it does with each kind of answer (FR-012, FR-023, NFR-INT-03).
// The real connector and mock are exercised in tests/integration/security-event-dispatch.test.ts.
import { describe, expect, it } from "vitest";
import { dispatchSecurityEvents } from "../../services/background/src/jobs/dispatch-security-events";
import { enqueueSecurityEvent } from "../../packages/security-domain/src/events/outbox";
import type { SecurityEvent, SecurityMonitoringPort } from "../../packages/security-domain/src/ports";
import { createFakeClock } from "../support/fake-clock";
import { createInMemorySecurityEventOutbox } from "../support/in-memory-elevation-store";
import { eventOf } from "../support/security-event-fixtures";

const START = new Date("2026-12-01T09:00:00.000Z");
const FAR_FUTURE = new Date("2100-01-01T00:00:00.000Z");

async function setUp(sendEvents: SecurityMonitoringPort["sendEvents"]) {
  const outbox = createInMemorySecurityEventOutbox();
  const clock = createFakeClock(START);
  await enqueueSecurityEvent(outbox, clock, "test:1", eventOf());
  await enqueueSecurityEvent(outbox, clock, "test:2", eventOf());
  const told: string[] = [];
  const run = () => dispatchSecurityEvents({ outbox, port: { sendEvents }, clock, reportToRunTeam: (message) => told.push(message) });
  return { outbox, clock, told, run };
}

describe("FR-012 NFR-INT-03: the dispatch job", () => {
  it("sends the due events as one batch under one key, and marks them delivered", async () => {
    const sent: { batch: readonly SecurityEvent[]; key: string }[] = [];
    const { outbox, run } = await setUp(async (batch, key) => {
      sent.push({ batch, key });
    });

    expect(await run()).toEqual({ delivered: 2, waiting: 0, held: 0 });

    expect(sent).toHaveLength(1);
    expect(sent[0].batch).toHaveLength(2);
    expect(await outbox.listDue(FAR_FUTURE)).toEqual([]);
  });

  it("sends the same batch under the same key when it is sent again after a failure", async () => {
    const keys: string[] = [];
    const { clock, run } = await setUp(async (_batch, key) => {
      keys.push(key);
      if (keys.length === 1) throw { category: "unavailable" };
    });

    await run();
    clock.advanceMinutes(1);
    await run();

    expect(keys).toHaveLength(2);
    expect(keys[1]).toBe(keys[0]);
  });

  it("keeps the events pending, counting the attempt, when the tool is unavailable", async () => {
    const { outbox, run } = await setUp(async () => {
      throw { category: "unavailable" };
    });

    expect(await run()).toEqual({ delivered: 0, waiting: 2, held: 0 });

    const waiting = await outbox.listDue(FAR_FUTURE);
    expect(waiting.map((entry) => [entry.status, entry.attempts, entry.lastErrorCategory])).toEqual([
      ["pending", 1, "unavailable"],
      ["pending", 1, "unavailable"],
    ]);
  });

  it("waits for the tool's Retry-After when it is longer than the back-off", async () => {
    const { outbox, run } = await setUp(async () => {
      throw { category: "throttled", retryAfterMilliseconds: 90_000 };
    });

    await run();

    const [entry] = await outbox.listDue(FAR_FUTURE);
    expect(new Date(entry.nextAttemptAt).getTime() - START.getTime()).toBe(90_000);
  });

  it("holds a batch the tool refuses, tells the run team without any event content, and does not send it again", async () => {
    let calls = 0;
    const { outbox, clock, told, run } = await setUp(async () => {
      calls += 1;
      throw { category: "forbidden" };
    });

    expect(await run()).toEqual({ delivered: 0, waiting: 0, held: 2 });
    clock.advanceMinutes(60);
    await run();

    expect(calls).toBe(1);
    expect(await outbox.listDue(FAR_FUTURE)).toEqual([]);
    expect(told).toHaveLength(1);
    expect(told[0]).toContain("forbidden");
    expect(told[0]).not.toContain("synthetic-user");
  });

  it("counts a duplicate answer as delivered once", async () => {
    const { outbox, run } = await setUp(async () => {
      throw { category: "duplicate" };
    });

    expect(await run()).toEqual({ delivered: 2, waiting: 0, held: 0 });
    expect(await outbox.listDue(FAR_FUTURE)).toEqual([]);
  });

  it("treats a failure it does not know as the tool being unavailable, so nothing is lost", async () => {
    const { outbox, run } = await setUp(async () => {
      throw new Error("something unexpected");
    });

    expect(await run()).toEqual({ delivered: 0, waiting: 2, held: 0 });
    expect(await outbox.listDue(FAR_FUTURE)).toHaveLength(2);
  });
});
