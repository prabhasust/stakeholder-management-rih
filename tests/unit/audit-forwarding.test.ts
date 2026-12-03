// Forwarding the Microsoft 365 audit events to the security monitoring tool, through the outbox.
// TS-AUD-04: every audit event read is forwarded once, a read after a failure resumes from the last time window,
// and the audit source sends nothing itself.
import { describe, expect, it } from "vitest";
import { createAuditForwarder, type AuditEventClassifier } from "../../packages/security-domain/src/events/audit-forwarding";
import type {
  AuditLabelsPort,
  AuditRecord,
  AuditWindow,
  SecurityEventOutbox,
} from "../../packages/security-domain/src/ports";
import { createFakeClock } from "../support/fake-clock";
import { createInMemorySecurityEventOutbox } from "../support/in-memory-elevation-store";
import { timeAfter } from "../support/security-event-fixtures";

const START = new Date("2026-12-01T09:00:00.000Z");
const FAR_FUTURE = new Date("2100-01-01T00:00:00.000Z");

function auditRecord(id: string, minutes: number, changes: Partial<AuditRecord> = {}): AuditRecord {
  return {
    id,
    at: timeAfter(minutes),
    operation: "FileAccessed",
    eventType: "record.read",
    userId: "synthetic-user-1",
    objectId: "PACK-ITEM-001",
    ...changes,
  };
}

/** A fake CON-12 port. It keeps every call, and it fails any call that is not a read of audit events. */
function fakeAuditPort(reads: (window: AuditWindow, callNumber: number) => AuditRecord[]) {
  const calls: string[] = [];
  const windows: AuditWindow[] = [];
  const notAllowed = (name: string) => async (): Promise<never> => {
    calls.push(name);
    throw new Error(`${name} must not be called by audit forwarding`);
  };
  const port: AuditLabelsPort = {
    async readAuditEvents(window) {
      calls.push("readAuditEvents");
      windows.push(window);
      return reads(window, windows.length);
    },
    listSensitivityLabels: notAllowed("listSensitivityLabels"),
    listRetentionLabels: notAllowed("listRetentionLabels"),
    applyLabels: notAllowed("applyLabels"),
    readLabels: notAllowed("readLabels"),
  };
  return { port, calls, windows };
}

/** Labels every record the same way and keeps the records it was asked about. The real one reads the record through CON-08. */
const labelledAsNetworkSensitive: AuditEventClassifier = {
  async classify() {
    return { scope: "network", sensitivity: "sensitive" };
  },
};

function allQueued(outbox: SecurityEventOutbox) {
  return outbox.listDue(FAR_FUTURE);
}

describe("FR-016 FR-021 US2-11: audit events are forwarded once", () => {
  it("queues every audit event read, once, with origin=m365_audit;auditId=<id>", async () => {
    const records = [auditRecord("audit-0001", 1), auditRecord("audit-0002", 2, { eventType: "record.export", operation: "FileDownloaded" })];
    const { port } = fakeAuditPort(() => records);
    const outbox = createInMemorySecurityEventOutbox();
    const clock = createFakeClock(START);

    const queued = await createAuditForwarder({ audit: port, outbox, clock, firstWindowStart: START, classifier: labelledAsNetworkSensitive }).forwardOnce();

    expect(queued).toBe(2);
    const entries = await allQueued(outbox);
    expect(entries.map((entry) => entry.eventKey)).toEqual(["audit:audit-0001", "audit:audit-0002"]);
    expect(entries.map((entry) => entry.event.detail)).toEqual([
      "origin=m365_audit;auditId=audit-0001",
      "origin=m365_audit;auditId=audit-0002",
    ]);
    expect(entries.map((entry) => entry.event.type)).toEqual(["record.read", "record.export"]);
    expect(entries.every((entry) => entry.event.source === "srih-hub" && entry.event.result === "allowed")).toBe(true);
    expect(entries.map((entry) => entry.event.user)).toEqual(["synthetic-user-1", "synthetic-user-1"]);
    expect(entries.map((entry) => entry.event.time)).toEqual([timeAfter(1), timeAfter(2)]);
    // The label is the classifier's, never a default of general.
    expect(entries.every((entry) => entry.event.scope === "network" && entry.event.sensitivity === "sensitive")).toBe(true);
  });

  it("adds the classifier's detail code to the detail, and nothing else", async () => {
    const { port } = fakeAuditPort(() => [auditRecord("audit-0009", 1)]);
    const outbox = createInMemorySecurityEventOutbox();
    const unreadable: AuditEventClassifier = { classify: async () => ({ scope: "hub", sensitivity: "restricted", detailCode: "restricted_record_unreadable" }) };

    await createAuditForwarder({ audit: port, outbox, clock: createFakeClock(START), firstWindowStart: START, classifier: unreadable }).forwardOnce();

    const [entry] = await allQueued(outbox);
    expect(entry.event).toMatchObject({ sensitivity: "restricted", detail: "origin=m365_audit;auditId=audit-0009;action=restricted_record_unreadable" });
  });

  it("forwards an event once even when it is read again, or read twice in one reply", async () => {
    const twice = [auditRecord("audit-0001", 1), auditRecord("audit-0001", 1)];
    const { port } = fakeAuditPort(() => twice);
    const outbox = createInMemorySecurityEventOutbox();
    const clock = createFakeClock(START);
    const forwarder = createAuditForwarder({ audit: port, outbox, clock, firstWindowStart: START, classifier: labelledAsNetworkSensitive });

    expect(await forwarder.forwardOnce()).toBe(1);
    clock.advanceMinutes(5);
    expect(await forwarder.forwardOnce()).toBe(0);

    expect(await allQueued(outbox)).toHaveLength(1);
  });

  it("a read after a failure starts again from the last window that worked", async () => {
    const { port, windows } = fakeAuditPort((_window, callNumber) => {
      if (callNumber === 2) throw { category: "unavailable" };
      return [auditRecord(`audit-000${callNumber}`, callNumber)];
    });
    const outbox = createInMemorySecurityEventOutbox();
    const clock = createFakeClock(START);
    const forwarder = createAuditForwarder({ audit: port, outbox, clock, firstWindowStart: START, classifier: labelledAsNetworkSensitive });

    await forwarder.forwardOnce(); // window 1: START to START, works
    clock.advanceMinutes(5);
    await expect(forwarder.forwardOnce()).rejects.toMatchObject({ category: "unavailable" }); // window 2: fails
    clock.advanceMinutes(5);
    await forwarder.forwardOnce(); // window 3: must start where window 1 ended

    expect(windows[0]).toEqual({ start: START.toISOString(), end: START.toISOString() });
    expect(windows[1].start).toBe(START.toISOString());
    expect(windows[2].start).toBe(START.toISOString());
    expect(windows[2].end).toBe(timeAfter(10));
    expect((await allQueued(outbox)).map((entry) => entry.eventKey)).toEqual(["audit:audit-0001", "audit:audit-0003"]);
  });

  it("a read that works moves the window on, so the next read starts where it ended", async () => {
    const { port, windows } = fakeAuditPort(() => []);
    const clock = createFakeClock(START);
    const forwarder = createAuditForwarder({ audit: port, outbox: createInMemorySecurityEventOutbox(), clock, firstWindowStart: START, classifier: labelledAsNetworkSensitive });

    await forwarder.forwardOnce();
    clock.advanceMinutes(5);
    await forwarder.forwardOnce();

    expect(windows[1]).toEqual({ start: windows[0].end, end: timeAfter(5) });
  });

  it("TS-AUD-04: the audit source sends nothing itself: only audit events are read, and the outbox is the only way out", async () => {
    const { port, calls } = fakeAuditPort(() => [auditRecord("audit-0001", 1)]);
    const outbox = createInMemorySecurityEventOutbox();
    const clock = createFakeClock(START);
    const forwarder = createAuditForwarder({ audit: port, outbox, clock, firstWindowStart: START, classifier: labelledAsNetworkSensitive });

    await forwarder.forwardOnce();

    expect(calls).toEqual(["readAuditEvents"]);
    expect(await allQueued(outbox)).toHaveLength(1);
  });
});
