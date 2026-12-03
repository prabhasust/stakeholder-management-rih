// Security events from the outbox to the monitoring tool: no event lost, none sent twice.
// TS-EVT-01, TS-EVT-05, TS-EVT-06, TS-OBX-01 (the rules). Requirements: NFR-SEC-L01 and NFR-SEC-L02 (every event type is sent).
//
// Part 1 tests the outbox rules in the security domain and always runs.
// Part 2 sends through the real connector and mock, so it runs once T061 adds the `security-monitoring` target
// to tests/support/conformance-targets.ts (with its dispatch hooks). It is not skipped by hand: the registry decides.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  enqueueSecurityEvent,
  holdEntries,
  listDueBatch,
  markDelivered,
  MAX_BATCH_SIZE,
  scheduleRetry,
} from "../../packages/security-domain/src/events/outbox";
import { SecurityEventRefused } from "../../packages/security-domain/src/events/security-event";
import type { SecurityEventOutbox } from "../../packages/security-domain/src/ports";
import { conformanceTargets, securityMonitoringDispatch } from "../support/conformance-targets";
import {
  getFromMock,
  setFault,
  simulatedOptions,
  startRun,
  startServerFor,
} from "../support/conformance-harness";
import { createFakeClock } from "../support/fake-clock";
import { createInMemorySecurityEventOutbox } from "../support/in-memory-elevation-store";
import { eventOf, oneEventOfEachType } from "../support/security-event-fixtures";

const START = new Date("2026-12-01T09:00:00.000Z");
const FAR_FUTURE = new Date("2100-01-01T00:00:00.000Z");

/** Every pending entry, whether or not it is due yet. */
function pendingEntries(outbox: SecurityEventOutbox) {
  return outbox.listDue(FAR_FUTURE);
}

describe("FR-012 NFR-INT-03: the outbox rules", () => {
  function setUp() {
    return { outbox: createInMemorySecurityEventOutbox(), clock: createFakeClock(START) };
  }

  it("enqueues a built event as pending and due at once, with no attempts", async () => {
    const { outbox, clock } = setUp();

    expect(await enqueueSecurityEvent(outbox, clock, "audit:0001", eventOf())).toBe("inserted");

    const [entry] = await listDueBatch(outbox, clock);
    expect(entry).toMatchObject({ eventKey: "audit:0001", status: "pending", attempts: 0, lastErrorCategory: null });
    expect(entry.nextAttemptAt).toBe(START.toISOString());
  });

  it("TS-EVT-03 FR-011: an event the builder refuses never reaches the outbox", async () => {
    const { outbox, clock } = setUp();

    await expect(enqueueSecurityEvent(outbox, clock, "audit:0002", eventOf({ detail: "step=requested;reason=fix_a_fault" })))
      .rejects.toBeInstanceOf(SecurityEventRefused);

    expect(await pendingEntries(outbox)).toEqual([]);
  });

  it("a second event with the same key is a duplicate and is ignored", async () => {
    const { outbox, clock } = setUp();
    await enqueueSecurityEvent(outbox, clock, "audit:0001", eventOf());

    expect(await enqueueSecurityEvent(outbox, clock, "audit:0001", eventOf({ type: "signin", detail: "action=signin" }))).toBe("duplicate");

    const entries = await pendingEntries(outbox);
    expect(entries).toHaveLength(1);
    expect(entries[0].event.type).toBe("record.read");
  });

  it("lists at most 100 due entries, oldest first (one batch for the monitoring tool)", async () => {
    const { outbox, clock } = setUp();
    for (let number = 0; number < MAX_BATCH_SIZE + 5; number += 1) {
      await enqueueSecurityEvent(outbox, clock, `audit:${String(number).padStart(4, "0")}`, eventOf());
    }

    const batch = await listDueBatch(outbox, clock);

    expect(batch).toHaveLength(100);
    expect(batch[0].eventKey).toBe("audit:0000");
    expect(batch[99].eventKey).toBe("audit:0099");
  });

  it("a delivered entry is not listed again", async () => {
    const { outbox, clock } = setUp();
    await enqueueSecurityEvent(outbox, clock, "audit:0001", eventOf());
    await enqueueSecurityEvent(outbox, clock, "audit:0002", eventOf());
    const [first] = await listDueBatch(outbox, clock);

    await markDelivered(outbox, [first]);

    expect((await listDueBatch(outbox, clock)).map((entry) => entry.eventKey)).toEqual(["audit:0002"]);
  });

  it("a retryable failure waits for the larger of the back-off and Retry-After, and counts the attempt", async () => {
    const { outbox, clock } = setUp();
    await enqueueSecurityEvent(outbox, clock, "audit:0001", eventOf());
    await enqueueSecurityEvent(outbox, clock, "audit:0002", eventOf());
    const [first, second] = await listDueBatch(outbox, clock);

    await scheduleRetry(outbox, clock, first, { category: "unavailable" }, 1_000);
    await scheduleRetry(outbox, clock, second, { category: "throttled", retryAfterMilliseconds: 30_000 }, 1_000);

    const [afterFirst, afterSecond] = await pendingEntries(outbox);
    expect(afterFirst).toMatchObject({ status: "pending", attempts: 1, lastErrorCategory: "unavailable" });
    expect(afterFirst.nextAttemptAt).toBe(new Date(START.getTime() + 1_000).toISOString());
    expect(afterSecond).toMatchObject({ status: "pending", attempts: 1, lastErrorCategory: "throttled" });
    expect(afterSecond.nextAttemptAt).toBe(new Date(START.getTime() + 30_000).toISOString());
  });

  it("an entry that is waiting is not due until its time, and is due at it", async () => {
    const { outbox, clock } = setUp();
    await enqueueSecurityEvent(outbox, clock, "audit:0001", eventOf());
    const [entry] = await listDueBatch(outbox, clock);
    await scheduleRetry(outbox, clock, entry, { category: "throttled", retryAfterMilliseconds: 30_000 }, 1_000);

    clock.advanceMinutes(0.4); // 24 s
    expect(await listDueBatch(outbox, clock)).toEqual([]);
    clock.advanceMinutes(0.1); // 30 s
    expect(await listDueBatch(outbox, clock)).toHaveLength(1);
  });

  it("NFR-INT-03 SC-002: there is no attempt cap: a thousand failures leave the entry pending", async () => {
    const { outbox, clock } = setUp();
    await enqueueSecurityEvent(outbox, clock, "audit:0001", eventOf());

    for (let attempt = 0; attempt < 1000; attempt += 1) {
      clock.advanceMinutes(1);
      const [entry] = await listDueBatch(outbox, clock);
      await scheduleRetry(outbox, clock, entry, { category: "unavailable" }, 1_000);
    }

    const [entry] = await pendingEntries(outbox);
    expect(entry).toMatchObject({ status: "pending", attempts: 1000 });
  });

  it("a failure that cannot be retried holds the entry for a person, with its category, and it is not listed", async () => {
    const { outbox, clock } = setUp();
    await enqueueSecurityEvent(outbox, clock, "audit:0001", eventOf());
    const [entry] = await listDueBatch(outbox, clock);

    await holdEntries(outbox, [entry], "bad_data");

    expect(await pendingEntries(outbox)).toEqual([]);
  });

  it("TS-OBX-01: the event and its key are the same after every update", async () => {
    const { outbox, clock } = setUp();
    await enqueueSecurityEvent(outbox, clock, "audit:0001", eventOf());
    const [before] = await listDueBatch(outbox, clock);

    await scheduleRetry(outbox, clock, before, { category: "timeout" }, 1_000);

    const [after] = await pendingEntries(outbox);
    expect(JSON.stringify(after.event)).toBe(JSON.stringify(before.event));
    expect(after.eventKey).toBe(before.eventKey);
  });
});

const monitoringTarget = conformanceTargets.find((target) => target.name === "security-monitoring");

describe.runIf(monitoringTarget !== undefined && securityMonitoringDispatch !== undefined)(
  "CON-13 and the monitoring mock: dispatch from the outbox",
  () => {
    const target = monitoringTarget!;
    const dispatch = securityMonitoringDispatch!;
    let server: Awaited<ReturnType<typeof startServerFor>>;

    beforeAll(async () => {
      server = await startServerFor(target);
    });
    afterAll(async () => {
      await server.stop();
    });

    async function setUpRun() {
      const run = await startRun(target, server.baseUrl);
      const clock = createFakeClock(START);
      const outbox = createInMemorySecurityEventOutbox();
      const port = dispatch.createPort(simulatedOptions(run, { clock }));
      return {
        run,
        clock,
        outbox,
        sendDue: () => dispatch.runDispatchOnce({ outbox, port, clock }),
      };
    }

    async function receivedEvents(run: Awaited<ReturnType<typeof startRun>>): Promise<{ type: string }[]> {
      const reply = await getFromMock(run, "/siem/events?pageSize=500", run.bearer);
      return (reply.body as { events: { type: string }[] }).events;
    }

    it("TS-EVT-01 SC-001 US2-1: ten of ten event types arrive, once each", async () => {
      const { run, clock, outbox, sendDue } = await setUpRun();
      const events = oneEventOfEachType();
      for (const [index, event] of events.entries()) await enqueueSecurityEvent(outbox, clock, `test:${index}`, event);

      await sendDue();

      const received = await receivedEvents(run);
      expect(received.map((event) => event.type).sort()).toEqual(events.map((event) => event.type).sort());
      expect(await pendingEntries(outbox)).toEqual([]);
    });

    it("TS-EVT-05 SC-002 US2-3: with the mock down for 30 minutes, the count received equals the count sent", async () => {
      const { run, clock, outbox, sendDue } = await setUpRun();
      const events = oneEventOfEachType();
      await setFault(server.baseUrl, run, "down");
      for (const [index, event] of events.entries()) await enqueueSecurityEvent(outbox, clock, `test:${index}`, event);

      for (let minute = 0; minute < 30; minute += 1) {
        await sendDue();
        clock.advanceMinutes(1);
      }
      const waiting = await pendingEntries(outbox);
      expect(waiting).toHaveLength(events.length); // none lost, none held, however many attempts failed
      expect(waiting.every((entry) => entry.status === "pending" && entry.attempts >= 1)).toBe(true);

      // The mock refuses a list with 503 while it is down (feedback pr-1, item 7), so look once it is back, before any resend.
      await setFault(server.baseUrl, run, "none");
      expect(await receivedEvents(run)).toEqual([]);
      for (let minute = 0; minute < 60 && (await pendingEntries(outbox)).length > 0; minute += 1) {
        await sendDue();
        clock.advanceMinutes(1);
      }

      expect(await receivedEvents(run)).toHaveLength(events.length);
      expect(await pendingEntries(outbox)).toEqual([]);
    });

    it("TS-EVT-06 US2-4: with the mock throttled the connector waits at least Retry-After before it sends again", async () => {
      const { run, clock, outbox, sendDue } = await setUpRun();
      await enqueueSecurityEvent(outbox, clock, "test:0", eventOf());
      await setFault(server.baseUrl, run, "throttled");

      await sendDue();

      const [waiting] = await pendingEntries(outbox);
      expect(waiting.lastErrorCategory).toBe("throttled");
      expect(new Date(waiting.nextAttemptAt).getTime() - START.getTime()).toBeGreaterThanOrEqual(30_000); // the mock says Retry-After: 30

      await setFault(server.baseUrl, run, "none");
      clock.advanceMinutes(0.4); // 24 s: not yet
      await sendDue();
      expect(await receivedEvents(run)).toEqual([]);
      clock.advanceMinutes(0.2); // 36 s: due
      await sendDue();
      expect(await receivedEvents(run)).toHaveLength(1);
    });

    it("TS-EVT-06 US2-4: in duplicate mode each event is stored once", async () => {
      const { run, clock, outbox, sendDue } = await setUpRun();
      for (let index = 0; index < 3; index += 1) await enqueueSecurityEvent(outbox, clock, `test:${index}`, eventOf());
      await setFault(server.baseUrl, run, "duplicate");

      await sendDue();

      expect(await receivedEvents(run)).toHaveLength(3);
      expect(await pendingEntries(outbox)).toEqual([]);
    });
  },
);
