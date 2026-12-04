// T021 (FR-025, NFR-SEC-L03): the pick-up health tracker (data-model §6). It sends one flow.failed per outage, keyed on
// the slot of the last successful run's start, once alertAfterMinutes have passed, whatever stopped the reads.
// What a caller observes: the outbox entries. Synthetic values only.
import { describe, expect, it } from "vitest";
import { createAccessChangeEvents } from "../../services/bff/src/directory-access/access-change-events";
import { createPickupHealth } from "../../services/bff/src/directory-access/pickup-health";
import { createPickupHealthTimer } from "../../services/bff/src/directory-access/pickup-health-timer";
import type { DirectoryPickupSettings } from "../../services/bff/src/directory-access/pickup-settings";
import { createFakeClock } from "../support/fake-clock";
import { createInMemorySecurityEventOutbox } from "../support/in-memory-elevation-store";

const SETTINGS: DirectoryPickupSettings = {
  groupIds: ["0e5a1000-0000-5000-8000-00000000f4a1"], everyMinutes: 15, anchor: "00:00:00Z",
  membershipMaxAgeMinutes: 60, alertAfterMinutes: 30, callTimeLimitSeconds: 20, retryLimit: 3,
};
const MINUTE = 60_000;
const at = (base: Date, minutes: number) => new Date(base.getTime() + minutes * MINUTE);

function replica(outbox = createInMemorySecurityEventOutbox(), processStart = new Date("2026-12-04T10:02:00Z")) {
  const clock = createFakeClock(processStart);
  const health = createPickupHealth({ events: createAccessChangeEvents({ outbox, clock }), settings: SETTINGS, processStartedAt: processStart });
  return { outbox, clock, health };
}

const flowFailed = async (outbox: ReturnType<typeof createInMemorySecurityEventOutbox>) =>
  (await outbox.listDue(new Date("2100-01-01T00:00:00Z"))).filter((entry) => entry.event.type === "flow.failed");

describe("pick-up health check (FR-025, data-model §6)", () => {
  it("TS-F009-HLT-01 FR-025 no event before alertAfterMinutes since the last success's start; one at it", async () => {
    const { outbox, health } = replica();
    const success = new Date("2026-12-04T10:16:00Z");
    health.onSuccess(success);
    await health.check(at(success, 29));
    expect(await flowFailed(outbox)).toHaveLength(0);
    await health.check(at(success, 30));
    const [entry] = await flowFailed(outbox);
    // The last success started at 10:16, in the 10:15 slot.
    expect(entry.eventKey).toBe("flow.failed:directory-pickup:20261204T101500Z");
  });

  it("TS-F009-HLT-01 FR-025 refusal is the last failure's category, or stopped when no run failed since the success", async () => {
    const failed = replica();
    const success = new Date("2026-12-04T10:16:00Z");
    failed.health.onSuccess(success);
    failed.health.onFailure(at(success, 15), "throttled");
    await failed.health.check(at(success, 30));
    expect((await flowFailed(failed.outbox))[0].event.detail).toContain("refusal=throttled");

    const stopped = replica();
    stopped.health.onSuccess(success);
    await stopped.health.check(at(success, 30));
    expect((await flowFailed(stopped.outbox))[0].event.detail).toContain("refusal=stopped");
  });

  it("TS-F009-HLT-02 FR-025 more checks in the same outage send no more events; a new outage after a success sends one more", async () => {
    const { outbox, health } = replica();
    const success = new Date("2026-12-04T10:16:00Z");
    health.onSuccess(success);
    for (const minutes of [30, 31, 45, 90]) await health.check(at(success, minutes));
    expect(await flowFailed(outbox)).toHaveLength(1);
    const nextSuccess = at(success, 95);
    health.onSuccess(nextSuccess);
    await health.check(at(nextSuccess, 10));
    expect(await flowFailed(outbox)).toHaveLength(1);
    await health.check(at(nextSuccess, 30));
    expect(await flowFailed(outbox)).toHaveLength(2);
  });

  it("TS-F009-HLT-01 FR-025 with no success since start, the process start counts as the last success", async () => {
    const processStart = new Date("2026-12-04T10:02:00Z");
    const { outbox, health } = replica(undefined, processStart);
    await health.check(at(processStart, 30));
    const [entry] = await flowFailed(outbox);
    expect(entry.eventKey).toBe("flow.failed:directory-pickup:20261204T100000Z");
  });

  it("TS-F009-HLT-06 FR-025 two replicas whose last success fell in the same slot send 1 flow.failed between them", async () => {
    const outbox = createInMemorySecurityEventOutbox();
    const a = replica(outbox);
    const b = replica(outbox);
    a.health.onSuccess(new Date("2026-12-04T10:16:00Z"));
    b.health.onSuccess(new Date("2026-12-04T10:20:00Z"));
    await a.health.check(new Date("2026-12-04T10:50:00Z"));
    await b.health.check(new Date("2026-12-04T10:50:00Z"));
    expect(await flowFailed(outbox)).toHaveLength(1);
  });

  it("TS-F009-HLT-06 FR-025 replicas whose last success fell in different slots send at most one each", async () => {
    const outbox = createInMemorySecurityEventOutbox();
    const a = replica(outbox);
    const b = replica(outbox);
    a.health.onSuccess(new Date("2026-12-04T10:14:00Z"));
    b.health.onSuccess(new Date("2026-12-04T10:16:00Z"));
    for (const minutes of [50, 55, 70]) {
      await a.health.check(at(new Date("2026-12-04T10:00:00Z"), minutes));
      await b.health.check(at(new Date("2026-12-04T10:00:00Z"), minutes));
    }
    expect(await flowFailed(outbox)).toHaveLength(2);
  });

  it("TS-F009-HLT-01 FR-025 snapshot gives the last success, its slot and the slot an event was sent for", async () => {
    const { health } = replica();
    health.onSuccess(new Date("2026-12-04T10:16:00Z"));
    await health.check(new Date("2026-12-04T10:46:00Z"));
    expect(health.snapshot()).toEqual({
      lastSuccessAt: new Date("2026-12-04T10:16:00Z"),
      lastSuccessSlot: new Date("2026-12-04T10:15:00Z"),
      eventSentForSlot: new Date("2026-12-04T10:15:00Z"),
    });
  });
});

describe("pick-up health timer (FR-025, Story 4 scenario 6)", () => {
  it("TS-F009-HLT-05 FR-013 checkNow runs one health check at the hub clock's time", async () => {
    const { outbox, clock, health } = replica();
    health.onSuccess(clock.now());
    const timer = createPickupHealthTimer({ health, clock });
    clock.advanceMinutes(30);
    await timer.checkNow();
    expect(await flowFailed(outbox)).toHaveLength(1);
  });
});
