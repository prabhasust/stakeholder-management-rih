// T021 (FR-011, NFR-SEC-L01): access changes become permission.change events through F-008's outbox (data-model §5),
// and a late pick-up becomes one flow.failed (§6). What a caller observes: the outbox entries, their keys and events.
// Synthetic ids only.
import { describe, expect, it } from "vitest";
import { createAccessChangeEvents } from "../../services/bff/src/directory-access/access-change-events";
import type { AccessChange } from "../../services/bff/src/directory-access/membership-record";
import { createFakeClock } from "../support/fake-clock";
import { createInMemorySecurityEventOutbox } from "../support/in-memory-elevation-store";

const USER = "0e5a1000-0000-5000-8000-00000000f301";
const GROUP = "0e5a1000-0000-5000-8000-00000000f3a1";
const OBSERVED = new Date("2026-12-04T10:05:00Z");
const SLOT_1 = new Date("2026-12-04T10:00:00Z");
const SLOT_2 = new Date("2026-12-04T10:15:00Z");
const ADDED: AccessChange = { directoryObjectId: USER, kind: "group_added", groupId: GROUP, observedAt: OBSERVED };

/** Two backend replicas: each has its own event writer, both over one shared outbox (F-008 ADR-001). */
function twoReplicas() {
  const outbox = createInMemorySecurityEventOutbox();
  const clock = createFakeClock(OBSERVED);
  return { outbox, clock, replicaA: createAccessChangeEvents({ outbox, clock }), replicaB: createAccessChangeEvents({ outbox, clock }) };
}

const pending = (outbox: ReturnType<typeof createInMemorySecurityEventOutbox>) => outbox.listDue(new Date("2100-01-01T00:00:00Z"));

describe("permission.change for each access change (FR-011, PI-01)", () => {
  it("TS-F009-EVT-01 FR-011 one change is one permission.change with the PI-01 values", async () => {
    const { outbox, replicaA } = twoReplicas();
    await replicaA.recordChanges([ADDED], SLOT_1);
    const [entry] = await pending(outbox);
    expect(entry.eventKey).toBe(`permission.change:${USER}:group_added:${GROUP}:${SLOT_1.toISOString()}`);
    expect(entry.event).toEqual({
      time: OBSERVED.toISOString(), source: "srih-hub", type: "permission.change", user: USER, scope: "hub",
      sensitivity: "general", record: { table: "directory_membership", id: USER }, result: "allowed",
      detail: `flowId=directory-pickup;action=group_added:${GROUP}`,
    });
  });

  it("TS-F009-EVT-01 NFR-SEC-L01 an account change names the account, not a group", async () => {
    const { outbox, replicaA } = twoReplicas();
    await replicaA.recordChanges([{ directoryObjectId: USER, kind: "account_disabled", observedAt: OBSERVED }], SLOT_1);
    const [entry] = await pending(outbox);
    expect(entry.eventKey).toBe(`permission.change:${USER}:account_disabled:account:${SLOT_1.toISOString()}`);
    expect(entry.event.detail).toBe("flowId=directory-pickup;action=account_disabled");
  });

  it("TS-F009-EVT-03 FR-011 two replicas that see a change in the same slot write exactly 1 outbox entry", async () => {
    const { outbox, replicaA, replicaB } = twoReplicas();
    await replicaA.recordChanges([ADDED], SLOT_1);
    await replicaB.recordChanges([ADDED], SLOT_1);
    expect(await pending(outbox)).toHaveLength(1);
  });

  it("TS-F009-EVT-03 FR-011 replicas that see it in different slots write at most one each, with the same user and action", async () => {
    const { outbox, replicaA, replicaB } = twoReplicas();
    await replicaA.recordChanges([ADDED], SLOT_1);
    await replicaA.recordChanges([ADDED], SLOT_1);
    await replicaB.recordChanges([ADDED], SLOT_2);
    const entries = await pending(outbox);
    expect(entries.length).toBeGreaterThanOrEqual(1);
    expect(entries.length).toBeLessThanOrEqual(2);
    expect(new Set(entries.map((e) => e.event.user))).toEqual(new Set([USER]));
    expect(new Set(entries.map((e) => e.event.detail))).toEqual(new Set([`flowId=directory-pickup;action=group_added:${GROUP}`]));
  });

  it("TS-F009-EVT-01 NFR-SEC-L01 no event holds an email address or a token", async () => {
    const { outbox, replicaA } = twoReplicas();
    await replicaA.recordChanges([ADDED, { directoryObjectId: USER, kind: "group_removed", groupId: GROUP, observedAt: OBSERVED }], SLOT_1);
    const text = JSON.stringify(await pending(outbox));
    expect(text).not.toContain("@");
    expect(text).not.toContain("eyJ");
  });
});

describe("flow.failed for a late pick-up (FR-025, PI-02)", () => {
  it("TS-F009-HLT-06 FR-025 the event names the outage by the last-success slot and the failure category", async () => {
    const { outbox, replicaA } = twoReplicas();
    await replicaA.recordLatePickup({ lastSuccessSlot: SLOT_1, category: "unavailable" });
    const [entry] = await pending(outbox);
    expect(entry.eventKey).toBe("flow.failed:directory-pickup:20261204T100000Z");
    expect(entry.event).toEqual({
      time: OBSERVED.toISOString(), source: "srih-hub", type: "flow.failed", user: "srih-directory-pickup", scope: "hub",
      sensitivity: "general", record: { table: "directory_pickup", id: "20261204T100000Z" }, result: "failed",
      detail: "flowId=directory-pickup;step=read_members;refusal=unavailable",
    });
  });

  it("TS-F009-HLT-06 FR-025 a stopped pick-up is named refusal=stopped", async () => {
    const { outbox, replicaA } = twoReplicas();
    await replicaA.recordLatePickup({ lastSuccessSlot: SLOT_1, category: "stopped" });
    expect((await pending(outbox))[0].event.detail).toBe("flowId=directory-pickup;step=read_members;refusal=stopped");
  });
});
