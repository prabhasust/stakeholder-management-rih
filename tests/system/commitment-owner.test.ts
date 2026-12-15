// F-021 T035 (TS-09; FR-005, FS-DM-08, FS-COM-02, NFR-DAT-01): changing a commitment's owner through the started system.
// The new owner must be a hub user who may open and own it; the earlier owner is kept when the change is refused; after a
// change the earlier owner's own-edit is refused and the new owner's allowed; one `owner` history row says who, when, from
// whom and to whom. The fault clause for `changeCommitmentOwner` is in commitment-faults.test.ts.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { commitmentContractErrors, commitmentDoors, laidCommitment } from "../support/commitment-doors";
import { pageOf, storedState, users, versionOfCommitment } from "../support/commitment-writes";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

const target = () => laidCommitment("COM-RACI");

/** PUT /owner as one user, on the commitment's current version. */
async function changeOwner(as: string, owner: string, commitmentId = target().id) {
  const token = await system.tokenFor(as);
  return commitmentDoors.change(system, token, "PUT", `/${commitmentId}/owner`, { owner }, { version: await versionOfCommitment(system, token, commitmentId) });
}

describe("T035 changing the owner (FR-005)", () => {
  it("fr_005 a hub user who may open and own it becomes the owner, and one owner history row says who changed it, when, from whom and to whom", async () => {
    const before = await pageOf(system, await system.tokenFor(users().lead), target().id);
    const reply = await changeOwner(users().lead, users().relOwner);
    expect(reply.status, reply.text).toBe(200);
    expect(commitmentContractErrors("CommitmentRecordView", reply.body)).toEqual([]);
    expect((reply.body.owner as { id: string }).id).toBe(users().relOwner);
    const rows = (reply.body.history as Array<{ field: string; fromValue: string | null; toValue: string | null; actedBy: { id: string }; actedOn: string }>).filter((line) => line.field === "owner");
    expect(rows.length).toBe(before.history.filter((line) => line.field === "owner").length + 1);
    const newest = rows[0];
    // The page shows names (or "Hidden" for a person the viewer may not see); the ids are in the stored row.
    expect(newest.actedBy.id).toBe(users().lead);
    expect(Number.isNaN(Date.parse(newest.actedOn))).toBe(false);
    const stored = system.records.readRows("srih_commitmenthistories")
      .filter((row) => String(row["_srih_commitment_value"]) === target().id && row["srih_field"] === "owner" && row["srih_tovalue"] === users().relOwner);
    expect(stored).toHaveLength(1);
    expect(stored[0]["srih_fromvalue"]).toBe(users().engagerOwner);
  });

  it("fr_005 a person who may not own it is refused naming owner, and the earlier owner is kept", async () => {
    // An Executive only, an Approver only and a Relationship Owner only hold no right to update commitments; the Retail-facing
    // Engager may not open this Network commitment at all.
    for (const [name, owner] of [["executive", users().execFull], ["approver", users().approver], ["relationship owner", users().relOwnerOnly], ["cannot open it", users().retailEngager]] as const) {
      system.records.reset();
      const before = storedState(system);
      const reply = await changeOwner(users().lead, owner);
      expect([reply.status, reply.body.field], `${name}: ${reply.text}`).toEqual([400, "owner"]);
      expect(storedState(system), name).toBe(before);
      expect((await pageOf(system, await system.tokenFor(users().lead), target().id)).owner.id).toBe(users().engagerOwner);
    }
  });

  it("fs_com_02 after a change the earlier owner's own-edit is refused and the new owner's is allowed", async () => {
    expect((await changeOwner(users().lead, users().relOwner)).status).toBe(200);
    const edit = async (as: string) => {
      const token = await system.tokenFor(as);
      return commitmentDoors.change(system, token, "PATCH", `/${target().id}`, { description: "An own edit." }, { version: await versionOfCommitment(system, token, target().id) });
    };
    const earlier = await edit(users().engagerOwner);
    expect([403, 404], earlier.text).toContain(earlier.status);
    const newOwner = await edit(users().relOwner);
    expect(newOwner.status, newOwner.text).toBe(200);
  });

  it("fr_005 the same owner again changes nothing and writes no history row", async () => {
    const token = await system.tokenFor(users().lead);
    const before = await pageOf(system, token, target().id);
    const reply = await changeOwner(users().lead, users().engagerOwner);
    expect(reply.status, reply.text).toBe(200);
    expect((reply.body.history as unknown[]).length).toBe(before.history.length);
  });

  it("fs_acc_02 a role that may not update commitments is refused and nothing is saved", async () => {
    const before = storedState(system);
    const reply = await changeOwner(users().execFull, users().relOwner);
    expect([403, 404], reply.text).toContain(reply.status);
    expect(storedState(system)).toBe(before);
  });
});
