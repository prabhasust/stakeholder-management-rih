// T011 (T-LOG-05, T-LOG-06, T-LOG-11 mock parts; RS-15; FR-015, FR-017, NFR-DAT-02, NFR-SEC-L04): the records mock
// lets only its backend service persona create an access log entry, sets the entry's time and writer itself, keeps
// the id the create sent, and refuses every change and delete, the service persona's included (AM-13).
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { API, startRecordsMock, type RunningRecordsMock } from "../support/records-mock-client";

const LOG = `${API}/srih_accesslogentries`;
const ACTING_USER = "6f1c1c2e-8f43-4d57-9a1e-0a6a6a2f9b12";

function entryBody(id: string = randomUUID()): Record<string, unknown> {
  return {
    srih_accesslogentryid: id, srih_requestid: "r1", srih_actinguser: ACTING_USER,
    srih_action: "read", srih_outcome: "refused", srih_receipt: "scope", srih_recordtable: "srih_interaction",
  };
}

let running: RunningRecordsMock;
beforeAll(async () => { running = await startRecordsMock(); });
afterAll(async () => { await running.close(); });
beforeEach(() => { running.mock.resetRun(running.run.runId); });

function asService(method: string, path: string, body?: unknown) {
  return running.call(undefined, method, path, { credential: running.run.serviceToken, body });
}

function storedEntry(id: string) {
  return running.mock.readRow(running.run.runId, "srih_accesslogentries", id);
}

describe("T-LOG-11 RS-15: only the backend service persona creates an entry", () => {
  it("fr_015 the service persona's create is kept under the id it sent, with createdon and createdby set by the mock", async () => {
    const id = randomUUID();
    const reply = await asService("POST", LOG, entryBody(id));
    expect(reply.status).toBe(204);
    const stored = storedEntry(id);
    expect(stored).toMatchObject({ srih_accesslogentryid: id, srih_actinguser: ACTING_USER, srih_action: "read" });
    expect(typeof stored?.createdon).toBe("string");
    expect(typeof stored?._createdby_value).toBe("string");
  });

  it("fr_015 a create with no srih_accesslogentryid is 400 and nothing is kept", async () => {
    const { srih_accesslogentryid: _dropped, ...withoutId } = entryBody();
    expect((await asService("POST", LOG, withoutId)).status).toBe(400);
    expect(running.mock.rowCount(running.run.runId, "srih_accesslogentries")).toBe(0);
  });

  it.each(["createdon", "createdby"])("nfr_sec_l04 a create that sends %s is 400", async (column) => {
    expect((await asService("POST", LOG, { ...entryBody(), [column]: "2026-12-03T00:00:00Z" })).status).toBe(400);
  });

  it.each(["SEED-USER-001", "SEED-USER-004", "SEED-USER-006"])("fr_017 a user persona (%s) gets 403 on create", async (persona) => {
    const reply = await running.call(persona, "POST", LOG, { body: entryBody() });
    expect(reply.status).toBe(403);
    expect(running.mock.rowCount(running.run.runId, "srih_accesslogentries")).toBe(0);
  });
});

describe("T-LOG-06 RS-15: no persona changes or deletes an entry (NFR-DAT-02)", () => {
  it("nfr_dat_02 update and delete are 403 for the service persona and for a user persona, and the entry is unchanged", async () => {
    const id = randomUUID();
    await asService("POST", LOG, entryBody(id));
    const before = storedEntry(id);
    const attempts = [
      await asService("PATCH", `${LOG}(${id})`, { srih_outcome: "allowed" }),
      await asService("DELETE", `${LOG}(${id})`),
      await running.call("SEED-USER-004", "PATCH", `${LOG}(${id})`, { body: { srih_outcome: "allowed" } }),
      await running.call("SEED-USER-004", "DELETE", `${LOG}(${id})`),
    ];
    expect(attempts.map((reply) => reply.status)).toEqual([403, 403, 403, 403]);
    expect(storedEntry(id)).toEqual(before);
  });
});

describe("T-LOG-11 the service persona's token is accepted in simulated mode only", () => {
  it("nfr_sec_a11 outside simulated mode the service persona's run-bound token is refused", async () => {
    const sandboxLike = await startRecordsMock({ mode: "sandbox" });
    try {
      const reply = await sandboxLike.call(undefined, "POST", LOG, { credential: sandboxLike.run.serviceToken, body: entryBody() });
      expect(reply.status).toBe(401);
    } finally {
      await sandboxLike.close();
    }
  });
});
