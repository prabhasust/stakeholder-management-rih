// F-042 T023 (T-DB-07, T-ID-03, T-CTR-01 for the refusals; FR-007, FR-007b, FR-015, FR-022, NFR-SEC-A11, NFR-INT-13, NFR-SEC-L01):
// who may use the reference-data routes, and whose identity reaches the database. The refusals are answered before anything is
// sent to the database mock, so its log gains no entry.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createSimulatedWiderBackendServices } from "../../scripts/simulated-wider-backend-services";
import { serveReferenceData } from "../../services/bff/src/api/reference-data";
import { requesterId } from "../helpers/export-expectations";
import { referenceBffContract, referenceCalls, startReferenceSystem, tokenOfRequester, type ReferenceAnswerOut, type ReferenceSystem } from "../helpers/reference-data-system";
import { personWithNoRole } from "../helpers/wider-mock-harness";

vi.setConfig({ testTimeout: 120_000 });

let ref: ReferenceSystem;
beforeAll(async () => { ref = await startReferenceSystem(); }, 240_000);
afterAll(async () => { await ref?.stop(); }, 60_000);

const mockRequests = () => ref.system.wider.database.requests();

describe("T-DB-07 who may read", () => {
  it.each([["no token", undefined], ["a bad token", "not-a-token"]])("answers 401 with %s and the mock log gains nothing", async (_case, bearer) => {
    const before = (await mockRequests()).length;
    const reply = await referenceCalls(ref.system).page(bearer, "projects");
    expect(reply.status).toBe(401);
    expect(referenceBffContract.validateDetailed("Problem", reply.json())).toEqual([]);
    expect(reply.json().type).toBe("urn:srih:problem:not_signed_in");
    expect((await mockRequests()).length).toBe(before);
  });

  it("answers 403 for a signed-in person who holds no hub role, and the mock log gains nothing", async () => {
    const noRole = personWithNoRole();
    expect(noRole, "the pack seeds a person with no hub role").toBeDefined();
    const token = await ref.system.tokenFor(noRole!);
    const before = (await mockRequests()).length;
    const calls = referenceCalls(ref.system);
    const replies = [await calls.page(token, "projects"), await calls.query(token, "sites-for-project", { projectId: "PRJ-001" })];
    for (const reply of replies) {
      expect(reply.status).toBe(403);
      expect(reply.json().type).toBe("urn:srih:problem:not_allowed");
      expect(referenceBffContract.validateDetailed("Problem", reply.json())).toEqual([]);
    }
    expect((await mockRequests()).length).toBe(before);
  });
});

describe("T-ID-03 whose identity reaches the database", () => {
  it("reaches the mock with the audience urn:srih:mock:database and retail-G's own oid, once per read", async () => {
    const token = await tokenOfRequester(ref.system, "retail-G");
    const before = (await mockRequests()).length;
    const requestId = randomUUID();
    const reply = await referenceCalls(ref.system).page(token, "projects", undefined, requestId);
    expect(reply.status).toBe(200);
    const added = (await mockRequests()).slice(before);
    // The mock accepts only its own audience, so an entry at all shows the token was minted for it; its oid is the person's.
    expect(added).toHaveLength(1);
    expect(added[0]).toMatchObject({ oid: requesterId("retail-G"), requestIdentifier: requestId, status: 200 });
    expect((reply.json() as ReferenceAnswerOut).status).toBe("available");
  });

  it("builds no services in a mode other than simulated, so the route answers not_available and no gateway exists", async () => {
    const mocks = {} as Parameters<typeof createSimulatedWiderBackendServices>[1];
    for (const mode of ["sandbox", "live", ""]) expect(createSimulatedWiderBackendServices(mode, mocks, new Set())).toBeUndefined();
    const served = await serveReferenceData(
      { referenceData: undefined } as never,
      { route: { operation: "readReferencePage", table: "projects" }, query: new URLSearchParams(), claims: { oid: requesterId("retail-G"), groups: [] } as never, requestId: randomUUID(), body: undefined },
    );
    expect(served).toMatchObject({ kind: "ok", body: { status: "not_available", reason: { code: "database_unavailable" } } });
  });
});
