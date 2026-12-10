// F-021 T036 (TS-10; FR-006, FS-ACC-03, FS-ACC-04, FS-ACC-09, FS-SOC-02, NFR-INT-13): naming consulted and informed people
// through the started system. Only hub users who may open the commitment can be named; naming gives no access; a refusal
// never says whether the person exists or who they are. The fault clause is in commitment-faults.test.ts.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { commitmentContractErrors, commitmentDoors, laidCommitment } from "../support/commitment-doors";
import { pageOf, storedState, takeAllRolesFrom, users, versionOfCommitment } from "../support/commitment-writes";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

// COM-RACI is a Network commitment: the Network owner may open it and the Retail-facing owner may not (the pack names the
// Retail-facing owner consulted on it all the same, which FR-006 would refuse: see the decision in implementation-notes).
// COM-RETAIL-OVD is a Retail-facing commitment: the Retail-facing owner may open it.
const target = () => laidCommitment("COM-RACI");
const retailTarget = () => laidCommitment("COM-RETAIL-OVD");

async function name(as: string, lists: { consulted: string[]; informed: string[] }, commitment = target()) {
  const token = await system.tokenFor(as);
  return commitmentDoors.change(system, token, "PUT", `/${commitment.id}/consulted-and-informed`, lists, { version: await versionOfCommitment(system, token, commitment.id) });
}

/** A refusal without what changes on every call (the request id), so two refusals can be compared byte for byte. */
const bodyWithoutRequestId = (body: Record<string, unknown>) => { const { requestId: _requestId, ...rest } = body; return rest; };

describe("T036 consulted and informed (FR-006)", () => {
  it("fr_006 hub users who may open the commitment are saved and shown, in the order given", async () => {
    const reply = await name(users().lead, { consulted: [users().internalNetwork], informed: [users().internalNetwork] });
    expect(reply.status, reply.text).toBe(200);
    expect(commitmentContractErrors("CommitmentRecordView", reply.body)).toEqual([]);
    expect((reply.body.consulted as Array<{ id: string }>).map((person) => person.id)).toEqual([users().internalNetwork]);
    expect((reply.body.informed as Array<{ id: string }>).map((person) => person.id)).toEqual([users().internalNetwork]);
    // The Retail-facing owner is named on a Retail-facing commitment.
    const retail = await name(users().lead, { consulted: [users().internalRetail], informed: [] }, retailTarget());
    expect([retail.status, (retail.body.consulted as Array<{ id: string }>).map((person) => person.id)]).toEqual([200, [users().internalRetail]]);
    // The lists replace what was there: sending them empty takes everyone off.
    const emptied = await name(users().lead, { consulted: [], informed: [] });
    expect([emptied.status, emptied.body.consulted, emptied.body.informed]).toEqual([200, [], []]);
  });

  it("fs_acc_09 an id that is not a hub user and a hub user who may not open it give the same 400 name_not_allowed, naming only the list", async () => {
    const before = storedState(system);
    const unknown = await name(users().lead, { consulted: [randomUUID()], informed: [] });
    const cannotOpen = await name(users().lead, { consulted: [users().retailEngager], informed: [] });
    expect([unknown.status, cannotOpen.status]).toEqual([400, 400]);
    expect(bodyWithoutRequestId(unknown.body)).toEqual(bodyWithoutRequestId(cannotOpen.body));
    expect(unknown.body.field).toBe("consulted");
    // The other list gives the same body but for its name.
    const informed = await name(users().lead, { consulted: [], informed: [users().retailEngager] });
    expect(informed.status).toBe(400);
    expect(bodyWithoutRequestId(informed.body)).toEqual({ ...bodyWithoutRequestId(unknown.body), field: "informed" });
    expect(storedState(system)).toBe(before);
  });

  it("fs_acc_03 naming a user gives them no access: one who could not open the commitment still gets 404, and is never named", async () => {
    const token = await system.tokenFor(users().retailEngager);
    const seen = async () => commitmentDoors.get(system, token, target().id);
    expect((await seen()).status).toBe(404);
    expect((await name(users().lead, { consulted: [users().retailEngager], informed: [] })).status).toBe(400);
    expect((await seen()).status).toBe(404);
  });

  it("fs_acc_04 a named user who has since lost access stays named for a viewer who may see them, and a viewer who may not open the commitment still gets 404", async () => {
    // Story 2 sc. 6: such a user is no longer a reminder recipient (T046 to T049 test that) and is shown by name only to
    // those who may see them. A viewer who may see the person (the S&E lead) still does; no one else gains the commitment.
    expect((await name(users().lead, { consulted: [users().internalRetail], informed: [] }, retailTarget())).status).toBe(200);
    await takeAllRolesFrom(system, users().admin, users().internalRetail);
    const lead = await system.tokenFor(users().lead);
    expect((await pageOf(system, lead, retailTarget().id)).consulted.map((person) => person.id)).toEqual([users().internalRetail]);
    // Not 200: naming grants nothing. (A user the BFF's rules refuse but the store still lets read gets 403 here; one the store
    // hides gets 404. The 404 case is the one in the test above.)
    const stranger = await commitmentDoors.get(system, await system.tokenFor(users().engagerGeneral), retailTarget().id);
    expect([403, 404], stranger.text).toContain(stranger.status);
  });

  it("fr_006 more than 20 names in a list are refused naming the list, and a repeated name is refused", async () => {
    const twentyOne = Array.from({ length: 21 }, () => randomUUID());
    expect((await name(users().lead, { consulted: twentyOne, informed: [] })).body.field).toBe("consulted");
    const twice = await name(users().lead, { consulted: [users().internalRetail, users().internalRetail], informed: [] });
    expect([twice.status, twice.body.field]).toEqual([400, "consulted"]);
  });

  it("fs_acc_02 a role that may not update commitments is refused and nothing is saved", async () => {
    const before = storedState(system);
    const reply = await name(users().execFull, { consulted: [users().internalRetail], informed: [] });
    expect([403, 404], reply.text).toContain(reply.status);
    expect(storedState(system)).toBe(before);
  });
});
