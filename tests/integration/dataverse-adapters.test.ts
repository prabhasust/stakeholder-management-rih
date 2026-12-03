// T104 (TS-RPT-02b, TS-OBX-01, TS-OBX-02 against the adapters; FR-008, FR-012, FR-003, NFR-DAT-02, US1-17).
// The same promises as tests/unit/audit-store-append-only.test.ts (T019), run against the three Dataverse adapters
// that talk to CON-08 in simulated mode, with the records mock behind it. The mock applies a copy of the security
// role (RS-14), so this is early warning, never proof (NFR-INT-11).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type {
  ElevationRequestRecord,
  ElevationStepRecord,
  SecurityEvent,
} from "../../packages/security-domain/src/ports";
import { createDataverseElevationRecordStore } from "../../services/background/src/adapters/dataverse-elevation-store";
import { createDataverseSecurityEventOutbox } from "../../services/background/src/adapters/dataverse-outbox";
import { createDataverseReadCursorStore } from "../../services/background/src/adapters/dataverse-read-cursor";
import { API } from "../support/records-mock-client";
import { requestLogOf, startConnectorHarness, type ConnectorHarness } from "../support/records-connector-harness";

// The hub service in simulation acts as a seeded user cleared to restricted, since the four tables are restricted.
const HUB_SERVICE = "SEED-USER-004";
const NOT_CLEARED = "SEED-USER-005";

let harness: ConnectorHarness;
beforeAll(async () => { harness = await startConnectorHarness(); });
afterAll(async () => { await harness.close(); });

const adaptersFor = (persona: string) => {
  const deps = { port: harness.connector, callContext: () => harness.as(persona) };
  return {
    audit: createDataverseElevationRecordStore(deps),
    outbox: createDataverseSecurityEventOutbox(deps),
    cursors: createDataverseReadCursorStore(deps),
  };
};

const submittedAt = "2026-12-01T09:00:00.000Z";
const request: ElevationRequestRecord = {
  requestId: "11111111-1111-4111-8111-111111111111",
  requesterId: "synthetic-requester-1",
  role: "support_admin",
  scopesOpened: ["network"],
  levelsOpened: ["sensitive"],
  reason: "Synthetic reason for a test",
  requestedMinutes: 30,
  submittedAt,
};
const step = (stepId: string, name: ElevationStepRecord["step"], at: string, extra: Partial<ElevationStepRecord> = {}): ElevationStepRecord => ({
  stepId, requestId: request.requestId, step: name, at, actorId: "hub-service", detailCode: null, ...extra,
});
const event: SecurityEvent = {
  time: submittedAt, source: "srih-hub", type: "privilege.elevated", user: "synthetic-requester-1", scope: "hub",
  sensitivity: "general", record: { table: "srih_elevationrequest", id: request.requestId }, result: "allowed", detail: "step=requested",
};

/** Calls a method the adapter must not have, so the test can say it was refused. */
function callMissing(store: object, name: string): void {
  (store as Record<string, (...args: unknown[]) => unknown>)[name]();
}

describe("T104 FR-008 NFR-DAT-02 the audit adapter only adds and reads (TS-RPT-02b)", () => {
  it("has no update or delete method, and calling one fails", () => {
    const { audit } = adaptersFor(HUB_SERVICE);
    for (const name of ["update", "updateRequest", "updateStep", "delete", "deleteRequest", "deleteStep"]) {
      expect(name in audit).toBe(false);
      expect(() => callMissing(audit, name)).toThrow();
    }
  });

  it("returns the request exactly as written, steps in the order they were added, and refuses a repeat", async () => {
    const { audit } = adaptersFor(HUB_SERVICE);
    await audit.appendRequest(request);
    await audit.appendStep(step("21111111-1111-4111-8111-111111111111", "requested", "2026-12-01T09:00:00.000Z"));
    await audit.appendStep(step("22222222-2222-4222-8222-222222222222", "tool_accepted", "2026-12-01T09:00:01.000Z", { toolRequestId: "tool-1" }));
    await audit.appendStep(step("23333333-3333-4333-8333-333333333333", "approved", "2026-12-01T09:05:00.000Z", { actorId: "approver-1", toolDecidedAt: "2026-12-01T09:04:59.000Z" }));

    expect(await audit.readRequest(request.requestId)).toEqual(request);
    expect((await audit.readSteps(request.requestId)).map((row) => row.step)).toEqual(["requested", "tool_accepted", "approved"]);
    expect((await audit.readSteps(request.requestId))[1]).toEqual(step("22222222-2222-4222-8222-222222222222", "tool_accepted", "2026-12-01T09:00:01.000Z", { toolRequestId: "tool-1" }));
    expect(await audit.listRequests()).toEqual([request]);

    await expect(audit.appendRequest(request)).rejects.toThrow();
    await expect(audit.appendStep(step("21111111-1111-4111-8111-111111111111", "requested", submittedAt))).rejects.toThrow();
    expect(await audit.readRequest(request.requestId)).toEqual(request);
  });

  it("refuses a step whose request is not stored, and reads an unknown request as nothing", async () => {
    const { audit } = adaptersFor(HUB_SERVICE);
    const orphan = { ...step("24444444-4444-4444-8444-444444444444", "lapsed", submittedAt), requestId: "99999999-9999-4999-8999-999999999999" };
    await expect(audit.appendStep(orphan)).rejects.toThrow();
    expect(await audit.readRequest("99999999-9999-4999-8999-999999999999")).toBeUndefined();
    expect(await audit.readSteps("99999999-9999-4999-8999-999999999999")).toEqual([]);
  });

  it("is refused a change or a delete by the store itself, for both audit tables (RS-14)", async () => {
    const { audit } = adaptersFor(HUB_SERVICE);
    await audit.appendRequest({ ...request, requestId: "31111111-1111-4111-8111-111111111111" });
    const rows = await harness.running.call(HUB_SERVICE, "GET", `${API}/srih_elevationrequests?$select=srih_elevationrequestid,srih_reason`);
    const row = rows.body.value[0];
    const path = `${API}/srih_elevationrequests(${row.srih_elevationrequestid})`;

    const change = await harness.running.call(HUB_SERVICE, "PATCH", path, { headers: { "If-Match": row["@odata.etag"] }, body: { srih_reason: "Rewritten" } });
    expect(change.status).toBe(403);
    expect((await harness.running.call(HUB_SERVICE, "DELETE", path)).status).toBe(403);
    expect((await harness.running.call(HUB_SERVICE, "GET", `${path}?$select=srih_reason`)).body.srih_reason).toBe("Synthetic reason for a test");

    const steps = await harness.running.call(HUB_SERVICE, "GET", `${API}/srih_elevationsteps?$select=srih_elevationstepid`);
    const stepPath = `${API}/srih_elevationsteps(${steps.body.value[0].srih_elevationstepid})`;
    expect((await harness.running.call(HUB_SERVICE, "DELETE", stepPath)).status).toBe(403);
  });

  it("is read only by a user cleared to restricted: a user cleared to sensitive sees no rows", async () => {
    const { audit } = adaptersFor(NOT_CLEARED);
    expect(await audit.listRequests()).toEqual([]);
    expect(await audit.readRequest(request.requestId)).toBeUndefined();
  });
});

describe("T104 FR-012 NFR-DAT-02 the outbox changes only its four delivery columns (TS-OBX-01)", () => {
  it("inserts once per key, and reports a second insert as a duplicate without changing the first", async () => {
    const { outbox } = adaptersFor(HUB_SERVICE);
    expect(await outbox.insert("elevation:41", event, "2026-12-01T09:00:00.000Z")).toBe("inserted");
    expect(await outbox.insert("elevation:41", { ...event, detail: "step=other" }, "2026-12-01T10:00:00.000Z")).toBe("duplicate");

    const due = await outbox.listDue(new Date("2026-12-01T09:30:00.000Z"));
    expect(due).toEqual([{ eventKey: "elevation:41", event, status: "pending", attempts: 0, nextAttemptAt: "2026-12-01T09:00:00.000Z", lastErrorCategory: null }]);
  });

  it("lists only pending entries that are due, oldest insert first, and records a delivery in the four columns", async () => {
    const { outbox } = adaptersFor(HUB_SERVICE);
    await outbox.insert("elevation:42", event, "2026-12-01T09:00:00.000Z");
    await outbox.insert("elevation:43", event, "2026-12-01T12:00:00.000Z");

    const noon = new Date("2026-12-01T10:00:00.000Z");
    expect((await outbox.listDue(noon)).map((entry) => entry.eventKey)).toEqual(["elevation:41", "elevation:42"]);

    await outbox.recordDelivery("elevation:41", { status: "delivered", attempts: 1 });
    await outbox.recordDelivery("elevation:42", { attempts: 2, nextAttemptAt: "2026-12-01T11:00:00.000Z", lastErrorCategory: "throttled" });
    expect((await outbox.listDue(noon)).map((entry) => entry.eventKey)).toEqual([]);
    const later = await outbox.listDue(new Date("2026-12-01T11:00:00.000Z"));
    expect(later).toEqual([{ eventKey: "elevation:42", event, status: "pending", attempts: 2, nextAttemptAt: "2026-12-01T11:00:00.000Z", lastErrorCategory: "throttled" }]);

    await outbox.recordDelivery("elevation:42", { lastErrorCategory: null });
    expect((await outbox.listDue(new Date("2026-12-01T11:00:00.000Z")))[0]?.lastErrorCategory).toBeNull();
  });

  it("refuses any other column or an unknown key before anything is sent, and the event never changes", async () => {
    const { outbox } = adaptersFor(HUB_SERVICE);
    const before = requestLogOf(harness).length;
    await expect(outbox.recordDelivery("elevation:42", { event: { ...event, detail: "x" } } as never)).rejects.toThrow();
    await expect(outbox.recordDelivery("elevation:42", { eventKey: "elevation:other" } as never)).rejects.toThrow();
    await expect(outbox.recordDelivery("elevation:none", { attempts: 1 })).rejects.toThrow();
    // Only the lookup of the unknown key reaches the store; the two refused columns send nothing.
    expect(requestLogOf(harness).length - before).toBeLessThanOrEqual(1);
    expect((await outbox.listDue(new Date("2026-12-01T13:00:00.000Z"))).find((entry) => entry.eventKey === "elevation:42")?.event).toEqual(event);
  });

  it("is refused a change of the event or a delete by the store itself (RS-14)", async () => {
    const rows = await harness.running.call(HUB_SERVICE, "GET", `${API}/srih_securityeventoutboxes?$select=srih_securityeventoutboxid`);
    const row = rows.body.value[0];
    const path = `${API}/srih_securityeventoutboxes(${row.srih_securityeventoutboxid})`;
    const change = await harness.running.call(HUB_SERVICE, "PATCH", path, { headers: { "If-Match": row["@odata.etag"] }, body: { srih_event: "{}" } });
    expect(change.status).toBe(403);
    expect((await harness.running.call(HUB_SERVICE, "DELETE", path)).status).toBe(403);
  });
});

describe("T104 FR-003 FR-008 the cursor table changes only cursor and updatedAt (TS-OBX-02)", () => {
  it("reads nothing before the first save, then the tool's string exactly as given, one row for each feed", async () => {
    const { cursors } = adaptersFor(HUB_SERVICE);
    expect(await cursors.read("requests")).toBeUndefined();

    await cursors.save("requests", { cursor: "Abc.123_x~y-z", updatedAt: "2026-12-01T09:00:00.000Z" });
    await cursors.save("requests", { cursor: "next-1", updatedAt: "2026-12-01T09:05:00.000Z" });
    await cursors.save("approval_attempts", { cursor: "attempts-1", updatedAt: "2026-12-01T09:06:00.000Z" });

    expect(await cursors.read("requests")).toEqual({ feed: "requests", cursor: "next-1", updatedAt: "2026-12-01T09:05:00.000Z" });
    expect(await cursors.read("approval_attempts")).toEqual({ feed: "approval_attempts", cursor: "attempts-1", updatedAt: "2026-12-01T09:06:00.000Z" });
    const rows = await harness.running.call(HUB_SERVICE, "GET", `${API}/srih_readcursors?$select=srih_feed`);
    expect(rows.body.value).toHaveLength(2);
  });

  it("clears a refused cursor and reads it back as absent", async () => {
    const { cursors } = adaptersFor(HUB_SERVICE);
    await cursors.save("requests", { cursor: undefined, updatedAt: "2026-12-01T09:10:00.000Z" });
    expect(await cursors.read("requests")).toEqual({ feed: "requests", cursor: undefined, updatedAt: "2026-12-01T09:10:00.000Z" });
  });

  it("refuses any other key, the feed included, and the store refuses a change of the feed or a delete (RS-14)", async () => {
    const { cursors } = adaptersFor(HUB_SERVICE);
    await expect(cursors.save("requests", { cursor: "a", updatedAt: submittedAt, feed: "approval_attempts" } as never)).rejects.toThrow();
    expect((await cursors.read("requests"))?.feed).toBe("requests");

    const rows = await harness.running.call(HUB_SERVICE, "GET", `${API}/srih_readcursors?$select=srih_readcursorid`);
    const row = rows.body.value[0];
    const path = `${API}/srih_readcursors(${row.srih_readcursorid})`;
    expect((await harness.running.call(HUB_SERVICE, "PATCH", path, { headers: { "If-Match": row["@odata.etag"] }, body: { srih_feed: "approval_attempts" } })).status).toBe(403);
    expect((await harness.running.call(HUB_SERVICE, "DELETE", path)).status).toBe(403);
  });
});
