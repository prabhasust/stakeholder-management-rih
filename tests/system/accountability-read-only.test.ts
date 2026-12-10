// F-026 T020 (TS-10; FR-008, FS-ACC-02, FR-010): the view is read only.
// - POST, PUT, PATCH and DELETE to each of the three paths answer as the answer key's `refusals` say (404 `not_found`), and
//   the same four methods to `/api/v1/accountability/{id}` answer 404 too; the store is the same before and after.
// - The GET routes are in place: GET on each of the three paths is claimed by the accountability route (it is never the
//   router's 404), so the 404s above are the refusal of a method, not a missing route.
// - A hidden direct read: GET `/api/v1/accountability/<ACV-CANARY's id>` as `engagerGeneral` gives the same status and body
//   as GET for a random id (the view has no item route, FR-010).
// Green at T026, and still green at T048.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { ACCOUNTABILITY_BASE, DOOR_PATHS, accountabilityKey, caseItemId, testerId } from "../support/accountability-doors";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** Every row of the tables the view reads, and the access log, as stored: what a write would change. */
function storedState(): string {
  const sets = ["srih_issues", "srih_commitments", "srih_risks", "srih_links", "srih_commitmenthistories"];
  return JSON.stringify(sets.map((entitySet) => system.records.readRows(entitySet)));
}

const storeCallsOf = (reply: DoorReply) => system.records.requestLog().filter((entry) => entry.requestIdentifier === reply.requestId).length;

describe("TS-10 no write through the view's paths (FR-008)", () => {
  it("fr_008 every refusal of the key: the key's status, not_found, no store call, the store unchanged", async () => {
    const refusals = accountabilityKey().refusals.filter((refusal) => refusal.method !== "GET");
    expect(refusals.length).toBe(12);
    const before = storedState();
    for (const refusal of refusals) {
      const reply = await callBackend(system, await system.tokenFor(testerId(refusal.tester)), refusal.method, refusal.path, { body: {}, headers: { "idempotency-key": randomUUID() } });
      const label = `${refusal.method} ${refusal.path}`;
      expect(reply.status, `${label}: ${reply.text}`).toBe(refusal.expectedStatus);
      expect(reply.body.type, label).toBe("urn:srih:problem:not_found");
      expect(storeCallsOf(reply), label).toBe(0);
    }
    expect(storedState()).toBe(before);
  });

  it.each(["POST", "PUT", "PATCH", "DELETE"])("fr_008 %s to /api/v1/accountability/{id} is 404 with no store call", async (method) => {
    const before = storedState();
    const reply = await callBackend(system, await system.tokenFor(testerId("engagerGeneral")), method, `${ACCOUNTABILITY_BASE}/${caseItemId("ACV-COM-OPEN")}`, { body: {} });
    expect(reply.status, reply.text).toBe(404);
    expect(storeCallsOf(reply)).toBe(0);
    expect(storedState()).toBe(before);
  });

  it("fr_008 the GET routes are in place: each path is claimed by the accountability route, never the router's 404", async () => {
    const token = await system.tokenFor(testerId("engagerGeneral"));
    for (const path of Object.values(DOOR_PATHS)) {
      const reply = await callBackend(system, token, "GET", path);
      expect(reply.status, `GET ${path}: ${reply.text}`).not.toBe(404);
    }
  });
});

describe("TS-10 a hidden item read directly looks like a missing one (FR-010)", () => {
  it("fr_010 GET /api/v1/accountability/<ACV-CANARY> and GET for a random id give the same status and body", async () => {
    const token = await system.tokenFor(testerId("engagerGeneral"));
    const hidden = await callBackend(system, token, "GET", `${ACCOUNTABILITY_BASE}/${caseItemId("ACV-CANARY")}`);
    const random = await callBackend(system, token, "GET", `${ACCOUNTABILITY_BASE}/${randomUUID()}`);
    expect(hidden.status).toBe(404);
    expect(hidden.status).toBe(random.status);
    const withoutRequestId = (reply: DoorReply) => ({ ...reply.body, requestId: undefined });
    expect(withoutRequestId(hidden)).toEqual(withoutRequestId(random));
    expect(hidden.text).not.toContain(caseItemId("ACV-CANARY"));
  });
});
