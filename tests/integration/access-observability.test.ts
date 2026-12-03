// T102 (FR-017, NFR-SEC-L01): one request's id is the same at every hop, so a person can follow it from the BFF's
// diagnostic line, through each CON-08 call to the records store, to the access log entry and its security event.
// The request is a refused log read, which crosses all four hops: the BFF writes its line, reads the settings as the
// caller and appends the refusal as the service identity (both CON-08), and sends access.denied. Synthetic data only.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildAccessEvents } from "../../services/bff/src/access/security-events";
import { fakeTokenFor, startAccessBackend, type AccessBackend } from "../support/access-backend";
import { answerKey, entriesOfRequest } from "../support/access-scripted-run";

const engager = answerKey.seededHubUsers.find((user) => user.roles.includes("engager"))!;

let world: AccessBackend;
beforeAll(async () => { world = await startAccessBackend(); });
afterAll(async () => { await world.close(); });

/** The request identifiers the records mock received, in order (its payload-free request log). */
const storeRequestIds = () => (world.records.manager.status(world.records.run.runId)?.requestLog ?? []).map((logged) => logged.requestIdentifier);

describe("the request id is the same at every hop (FR-017, NFR-SEC-L01)", () => {
  it("fr_017 the BFF diagnostic, every CON-08 call, the entry's requestId and the event's detail all hold the caller's x-request-id", async () => {
    const requestId = randomUUID();
    const storeCallsBefore = storeRequestIds().length;
    const query = new URLSearchParams({ record: `srih_interaction:${randomUUID()}` });

    const reply = await world.backend.request(`/api/v1/access-log/entries?${query.toString()}`, {
      headers: { authorization: `Bearer ${fakeTokenFor(engager)}`, "x-request-id": requestId },
    });

    expect(reply.status).toBe(403);
    expect(reply.headers["x-request-id"]).toBe(requestId);
    // 1. The BFF's own diagnostic line.
    expect(world.backend.log.entries.filter((line) => line.requestId === requestId).length).toBeGreaterThan(0);
    // 2. Every CON-08 call this request made: the settings read as the caller and the entry append as the service.
    const storeCalls = storeRequestIds().slice(storeCallsBefore);
    expect(storeCalls.length).toBeGreaterThanOrEqual(2);
    expect(storeCalls).toEqual(storeCalls.map(() => requestId));
    // 3. The access log entry.
    expect(entriesOfRequest(world, requestId).map((entry) => entry.srih_requestid)).toEqual([requestId]);
    // 4. The security event's detail.
    const details = world.events.filter((facts) => facts.requestId === requestId)
      .flatMap((facts) => buildAccessEvents(facts, new Date().toISOString()).map((built) => built.event.detail));
    expect(details).toHaveLength(1);
    expect(details[0]).toContain(`requestId=${requestId}`);
  });
});
