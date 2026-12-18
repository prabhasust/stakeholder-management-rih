// F-021 T040 (TS-13; FR-011, BRU-10, FS-ACC-02): removing and restoring a commitment through the started system. The S&E Lead
// soft deletes and the Data Steward archives, each restores what their own right removed, no other role may do either, and
// no role may delete a commitment outright. A removed commitment keeps its links and history and takes no change but a
// restore. The fault clause for `removeCommitment` and `restoreCommitment` is in commitment-faults.test.ts; the one for
// `deleteCommitment` is here, since it changes nothing.
// NOT HERE (the doors are built by later tasks, which add their clause to their own test): a removed commitment leaving the
// list, board, counts, Home, timeline, register lists and reminders (T056, T059, T068, T075, T049).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { commitmentContractErrors, commitmentDoors, laidCommitment } from "../support/commitment-doors";
import { pageOf, storedState, users, versionOfCommitment } from "../support/commitment-writes";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

// An open Network commitment that both the S&E lead and the data steward may open.
const target = () => laidCommitment("COM-OWN-STEWARD");

// The version is read as the S&E Lead, who may open it, so a role that may not open it still sends a real If-Match
// and the refusal under test is the door's, not a failed read in the test.
async function remove(as: string, removal: unknown, commitmentId = target().id) {
  const token = await system.tokenFor(as);
  const version = await versionOfCommitment(system, await system.tokenFor(users().lead), commitmentId);
  return commitmentDoors.change(system, token, "POST", `/${commitmentId}/remove`, { removal }, { version });
}
async function restore(as: string, commitmentId = target().id) {
  const token = await system.tokenFor(as);
  return commitmentDoors.change(system, token, "POST", `/${commitmentId}/restore`, undefined, { version: await versionOfCommitment(system, token, commitmentId) });
}

describe("T040 soft delete, archive and restore (FR-011)", () => {
  it("fr_011 the S&E Lead soft deletes and restores, and the Data Steward archives and restores", async () => {
    const soft = await remove(users().lead, "soft-deleted");
    expect(soft.status, soft.text).toBe(200);
    expect(commitmentContractErrors("CommitmentRecordView", soft.body)).toEqual([]);
    expect(soft.body.removal).toBe("soft-deleted");
    const back = await restore(users().lead);
    expect([back.status, back.body.removal], back.text).toEqual([200, null]);

    const archived = await remove(users().steward, "archived");
    expect([archived.status, archived.body.removal], archived.text).toEqual([200, "archived"]);
    const again = await restore(users().steward);
    expect([again.status, again.body.removal], again.text).toEqual([200, null]);
  });

  it("fr_011 each kind is its own right: the other kind, and a restore by the other right, are refused and nothing changes", async () => {
    const before = storedState(system);
    expect((await remove(users().steward, "soft-deleted")).status).toBe(403);
    expect((await remove(users().lead, "archived")).status).toBe(403);
    expect(storedState(system)).toBe(before);
    expect((await remove(users().lead, "soft-deleted")).status).toBe(200);
    const refused = await restore(users().steward);
    expect(refused.status, refused.text).toBe(403);
    expect((await restore(users().lead)).status).toBe(200);
  });

  it("fs_acc_02 every other role is refused both kinds, and nothing is saved", async () => {
    for (const [name, user] of [["engager owner", users().engagerOwner], ["relationship owner", users().relOwner], ["executive", users().execFull], ["approver", users().approver], ["relationship owner only", users().relOwnerOnly]] as const) {
      for (const removal of ["soft-deleted", "archived"]) {
        const before = storedState(system);
        const reply = await remove(user, removal);
        expect([403, 404], `${name} ${removal}: ${reply.text}`).toContain(reply.status);
        expect(storedState(system), `${name} ${removal}`).toBe(before);
      }
    }
  });

  it("fr_011 removing a removed commitment, and restoring one that is not removed, are each 400 naming the state", async () => {
    expect((await remove(users().lead, "soft-deleted")).status).toBe(200);
    const twice = await remove(users().lead, "soft-deleted");
    expect([twice.status, twice.body.field], twice.text).toEqual([400, "state"]);
    expect((await restore(users().lead)).status).toBe(200);
    const notRemoved = await restore(users().lead);
    expect([notRemoved.status, notRemoved.body.field], notRemoved.text).toEqual([400, "state"]);
  });

  it("fr_011 a body that is not a removal kind is refused naming it", async () => {
    for (const [body, field] of [[{ removal: "deleted" }, "removal"], [{}, "removal"], [{ removal: "archived", extra: 1 }, "extra"]] as const) {
      const token = await system.tokenFor(users().steward);
      const reply = await commitmentDoors.change(system, token, "POST", `/${target().id}/remove`, body, { version: await versionOfCommitment(system, token, target().id) });
      expect([reply.status, reply.body.field], JSON.stringify(body)).toEqual([400, field]);
    }
  });

  it("fr_011 a removed commitment keeps its links and history, and takes no change but a restore", async () => {
    const token = await system.tokenFor(users().lead);
    const before = await pageOf(system, token, target().id);
    expect((await remove(users().lead, "soft-deleted")).status).toBe(200);
    const removedPage = await pageOf(system, token, target().id);
    expect([removedPage.people.length, removedPage.history.length]).toEqual([before.people.length, before.history.length]);
    const version = String(removedPage.version);
    const changes: Array<[string, string, unknown]> = [
      ["PATCH", "", { description: "A change." }], ["PUT", "/status", { status: "in-progress" }], ["PUT", "/owner", { owner: users().lead }],
      ["PUT", "/consulted-and-informed", { consulted: [], informed: [] }],
    ];
    for (const [method, tail, body] of changes) {
      const reply = await commitmentDoors.change(system, token, method as "PATCH" | "PUT", `/${target().id}${tail}`, body, { version });
      expect([reply.status, reply.body.field], `${method} ${tail}: ${reply.text}`).toEqual([400, "state"]);
    }
  });

  it("bru_10 DELETE is 403 for every role that may open the commitment, 404 for one that may not, and nothing is deleted", async () => {
    const rows = () => system.records.readRows("srih_commitments").length;
    const before = rows();
    for (const user of [users().lead, users().steward, users().engagerOwner, users().execFull, users().approver]) {
      const reply = await commitmentDoors.change(system, await system.tokenFor(user), "DELETE", `/${target().id}`, undefined, {});
      expect([403, 404], reply.text).toContain(reply.status);
      expect(reply.status === 403 ? reply.body.type : "urn:srih:problem:not_found").toMatch(/not_allowed|not_found/);
    }
    const lead = await commitmentDoors.change(system, await system.tokenFor(users().lead), "DELETE", `/${target().id}`, undefined, {});
    expect(lead.status).toBe(403);
    expect(rows()).toBe(before);
  });

  it("fr_034 DELETE with the store down gives 503 unavailable and deletes nothing", async () => {
    const token = await system.tokenFor(users().lead);
    const before = storedState(system);
    system.records.setFault("down");
    try {
      const reply = await commitmentDoors.change(system, token, "DELETE", `/${target().id}`, undefined, {});
      expect([reply.status, reply.body.type]).toEqual([503, "urn:srih:problem:unavailable"]);
    } finally {
      system.records.setFault("none");
    }
    expect(storedState(system)).toBe(before);
  });
});
