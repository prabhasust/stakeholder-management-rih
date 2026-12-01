// Append-only audit tables and working-state tables (FR-008, FR-012, FR-003, NFR-DAT-02, US1-17).
// TS-RPT-02b: the audit adapter has no update or delete and refuses one; a step never rewrites its request.
// TS-OBX-01: the outbox changes only its four delivery columns. TS-OBX-02: the cursor changes only cursor and updatedAt.
import { describe, expect, it } from "vitest";
import type {
  ElevationRequestRecord,
  ElevationStepRecord,
  SecurityEvent,
} from "../../packages/security-domain/src/ports";
import {
  createInMemoryElevationRecordStore,
  createInMemoryReadCursorStore,
  createInMemorySecurityEventOutbox,
} from "../support/in-memory-elevation-store";

const submittedAt = "2026-12-01T09:00:00.000Z";

const request: ElevationRequestRecord = {
  requestId: "11111111-1111-4111-8111-111111111111",
  requesterId: "synthetic-requester-1",
  role: "placeholder-support-role-a",
  scopesOpened: ["scope-a"],
  levelsOpened: ["sensitive"],
  reason: "Synthetic reason for a test",
  requestedMinutes: 30,
  submittedAt,
};

function step(stepId: string, name: ElevationStepRecord["step"], at: string, detailCode: string | null = null): ElevationStepRecord {
  return { stepId, requestId: request.requestId, step: name, at, actorId: "hub-service", detailCode };
}

const event: SecurityEvent = {
  time: submittedAt,
  source: "srih-hub",
  type: "privilege.elevated",
  user: "synthetic-requester-1",
  scope: "hub",
  sensitivity: "general",
  record: { table: "srih_elevationrequest", id: request.requestId },
  result: "allowed",
  detail: "step=requested",
};

/** Calls a method the adapter must not have, so the test can say it was refused. */
function callMissing(store: object, name: string): void {
  (store as Record<string, (...args: unknown[]) => unknown>)[name]();
}

describe("F-008 audit store is append-only (TS-RPT-02b)", () => {
  it("FR-008 NFR-DAT-02: the adapter has no update or delete method, and calling one fails", () => {
    const store = createInMemoryElevationRecordStore();

    for (const name of ["update", "updateRequest", "updateStep", "delete", "deleteRequest", "deleteStep"]) {
      expect(name in store).toBe(false);
      expect(() => callMissing(store, name)).toThrow();
    }
  });

  it("FR-008: a lapse, an approval and a failed CON-14 call each add a step row and leave the request row byte-identical", async () => {
    const store = createInMemoryElevationRecordStore();
    await store.appendRequest(request);
    const before = JSON.stringify(await store.readRequest(request.requestId));

    await store.appendStep(step("s1", "lapsed", "2026-12-01T09:30:00.000Z"));
    await store.appendStep(step("s2", "approval_refused_by_hub", "2026-12-01T09:31:00.000Z", "approval_after_lapse"));
    await store.appendStep(step("s3", "refused_at_submission", "2026-12-01T09:32:00.000Z", "tool_unavailable"));

    expect(JSON.stringify(await store.readRequest(request.requestId))).toBe(before);
    const steps = await store.readSteps(request.requestId);
    expect(steps.map((row) => row.stepId)).toEqual(["s1", "s2", "s3"]);
  });

  it("FR-008: a request or step written twice under the same key is refused, and the first row stays", async () => {
    const store = createInMemoryElevationRecordStore();
    await store.appendRequest(request);
    await store.appendStep(step("s1", "requested", submittedAt));

    await expect(store.appendRequest({ ...request, reason: "changed" })).rejects.toThrow();
    await expect(store.appendStep(step("s1", "lapsed", "2026-12-01T10:00:00.000Z"))).rejects.toThrow();

    expect((await store.readRequest(request.requestId))?.reason).toBe(request.reason);
    expect((await store.readSteps(request.requestId)).map((row) => row.step)).toEqual(["requested"]);
  });

  it("NFR-DAT-02: changing a row that was read does not change the stored row", async () => {
    const store = createInMemoryElevationRecordStore();
    await store.appendRequest(request);

    const copy = await store.readRequest(request.requestId);
    (copy as ElevationRequestRecord).reason = "changed after reading";
    (copy as ElevationRequestRecord).scopesOpened.push("scope-z");

    expect(await store.readRequest(request.requestId)).toEqual(request);
  });

  it("FR-008: a step for a request that does not exist is refused", async () => {
    const store = createInMemoryElevationRecordStore();

    await expect(store.appendStep(step("s1", "requested", submittedAt))).rejects.toThrow();
  });
});

describe("F-008 outbox updates only its delivery columns (TS-OBX-01)", () => {
  const dueAt = new Date("2026-12-01T09:00:00.000Z");

  it("FR-012: an update of status, attempts, nextAttemptAt and lastErrorCategory is accepted", async () => {
    const outbox = createInMemorySecurityEventOutbox();
    await outbox.insert("elevation:s1", event, dueAt.toISOString());

    await outbox.recordDelivery("elevation:s1", {
      status: "pending",
      attempts: 2,
      nextAttemptAt: "2026-12-01T09:05:00.000Z",
      lastErrorCategory: "unavailable",
    });

    expect(await outbox.listDue(dueAt)).toEqual([]);
    const [entry] = await outbox.listDue(new Date("2026-12-01T09:05:00.000Z"));
    expect(entry).toMatchObject({ eventKey: "elevation:s1", status: "pending", attempts: 2, lastErrorCategory: "unavailable" });
  });

  it("FR-012: an update of event or eventKey is refused and nothing changes", async () => {
    const outbox = createInMemorySecurityEventOutbox();
    await outbox.insert("elevation:s1", event, dueAt.toISOString());

    await expect(outbox.recordDelivery("elevation:s1", { event: { ...event, user: "someone-else" } } as never)).rejects.toThrow();
    await expect(outbox.recordDelivery("elevation:s1", { eventKey: "elevation:s2" } as never)).rejects.toThrow();
    await expect(outbox.recordDelivery("elevation:s1", { status: "delivered", eventKey: "elevation:s2" } as never)).rejects.toThrow();

    const [entry] = await outbox.listDue(dueAt);
    expect(entry.eventKey).toBe("elevation:s1");
    expect(entry.event).toEqual(event);
    expect(entry.status).toBe("pending");
  });

  it("FR-012: a delivered or held entry is no longer due, and an unknown key is refused", async () => {
    const outbox = createInMemorySecurityEventOutbox();
    await outbox.insert("elevation:s1", event, dueAt.toISOString());
    await outbox.insert("elevation:s2", event, dueAt.toISOString());
    await outbox.recordDelivery("elevation:s1", { status: "delivered" });
    await outbox.recordDelivery("elevation:s2", { status: "held", lastErrorCategory: "bad_data" });

    expect(await outbox.listDue(dueAt)).toEqual([]);
    await expect(outbox.recordDelivery("elevation:none", { status: "delivered" })).rejects.toThrow();
  });

  it("FR-012: a second insert with the same key is ignored as a duplicate", async () => {
    const outbox = createInMemorySecurityEventOutbox();

    expect(await outbox.insert("elevation:s1", event, dueAt.toISOString())).toBe("inserted");
    expect(await outbox.insert("elevation:s1", { ...event, user: "other" }, dueAt.toISOString())).toBe("duplicate");

    const due = await outbox.listDue(dueAt);
    expect(due).toHaveLength(1);
    expect(due[0].event.user).toBe(event.user);
  });

  it("NFR-DAT-02: the outbox has no delete method", () => {
    const outbox = createInMemorySecurityEventOutbox();

    expect("delete" in outbox).toBe(false);
    expect(() => callMissing(outbox, "delete")).toThrow();
  });
});

describe("F-008 read cursor updates only cursor and updatedAt (TS-OBX-02)", () => {
  const toolCursor = "Cur_sor.9~a-Z";

  it("FR-003: the cursor is saved and read back as the tool's own string, unchanged", async () => {
    const cursors = createInMemoryReadCursorStore();
    expect(await cursors.read("requests")).toBeUndefined();

    await cursors.save("requests", { cursor: toolCursor, updatedAt: submittedAt });

    expect(await cursors.read("requests")).toEqual({ feed: "requests", cursor: toolCursor, updatedAt: submittedAt });
    expect(await cursors.read("approval_attempts")).toBeUndefined();
  });

  it("FR-003: a save can clear the cursor, as the hub does when the tool refuses a stored cursor", async () => {
    const cursors = createInMemoryReadCursorStore();
    await cursors.save("requests", { cursor: toolCursor, updatedAt: submittedAt });

    await cursors.save("requests", { cursor: undefined, updatedAt: "2026-12-01T09:10:00.000Z" });

    expect(await cursors.read("requests")).toEqual({ feed: "requests", cursor: undefined, updatedAt: "2026-12-01T09:10:00.000Z" });
  });

  it("FR-003: a save that carries feed or any other column is refused and nothing changes", async () => {
    const cursors = createInMemoryReadCursorStore();
    await cursors.save("requests", { cursor: toolCursor, updatedAt: submittedAt });

    await expect(cursors.save("requests", { cursor: "x", updatedAt: submittedAt, feed: "approval_attempts" } as never)).rejects.toThrow();
    await expect(cursors.save("requests", { cursor: "x", updatedAt: submittedAt, note: "n" } as never)).rejects.toThrow();

    expect(await cursors.read("requests")).toEqual({ feed: "requests", cursor: toolCursor, updatedAt: submittedAt });
    expect(await cursors.read("approval_attempts")).toBeUndefined();
  });

  it("NFR-DAT-02: the cursor store has no delete method", () => {
    const cursors = createInMemoryReadCursorStore();

    expect("delete" in cursors).toBe(false);
    expect(() => callMissing(cursors, "delete")).toThrow();
  });
});
