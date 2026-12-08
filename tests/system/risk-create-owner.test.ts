// F-023 T034 (TS-09; FR-007, FS-DM-08): who may be named the owner of a new risk. A user who could not edit the risk as
// its owner, or could not open it, is refused with nothing saved.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { riskDoors } from "../support/risk-doors";
import { newRiskBody, storedState, users } from "../support/risk-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const createOwnedBy = async (owner: string, changes: Record<string, unknown> = {}) =>
  riskDoors.change(system, await system.tokenFor(users().lead), "POST", "", newRiskBody({ owner, ...changes }));

describe("T034 the owner of a new risk (FR-007)", () => {
  it.each([
    ["an Executive only", "execFull", {}],
    ["an Approver only", "approver", {}],
    ["a Relationship Owner only", "relOwnerOnly", {}],
    ["a user of the other team", "retailOwner", {}],
    ["a user not cleared for its level", "engagerGeneral", { sensitivity: "sensitive" }],
  ])("fs_dm_08 naming %s is refused as owner_cannot_own and saves nothing", async (_who, profile, changes) => {
    const before = storedState(system);
    const reply = await createOwnedBy(users()[profile], changes);
    expect(reply.status, reply.text).toBe(400);
    expect(reply.body).toMatchObject({ type: "urn:srih:problem:bad_request", field: "owner" });
    expect(storedState(system)).toBe(before);
  });

  it("fr_007 a user id that is no hub user is refused the same way", async () => {
    const reply = await createOwnedBy("1f0f0000-0000-4000-8000-000000000034");
    expect([reply.status, reply.body.field], reply.text).toEqual([400, "owner"]);
  });

  it.each(["lead", "steward", "engagerOwner", "relOwner"])("fr_007 %s may be named", async (profile) => {
    const reply = await createOwnedBy(users()[profile]);
    expect(reply.status, reply.text).toBe(201);
    expect((reply.body.owner as { id: string }).id).toBe(users()[profile]);
  });
});
