// F-021 T067 (TS-24; FR-025, FS-DM-01, FS-DM-04, FS-ADM-02, BRU-09): linking a person to a commitment and ending a link, through the
// started system. The right is F-006 `edit` on the commitment alone. The fault clause for both doors is in commitment-faults.test.ts.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { commitmentContractErrors, commitmentDoors, laidCommitment } from "../support/commitment-doors";
import { pageOf, storedState, users, versionOfCommitment } from "../support/commitment-writes";
import { peopleOf, rolesFor } from "../support/risk-linking";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

interface Link { linkId: string; version: string; person: { id: string }; role: { id: string; retired: boolean } }

async function addTo(profile: string, caseId: string, body: unknown): Promise<DoorReply> {
  return commitmentDoors.change(system, await system.tokenFor(users()[profile]), "POST", `/${laidCommitment(caseId).id}/people`, body);
}
async function endOn(profile: string, caseId: string, linkId: string, version: string): Promise<DoorReply> {
  return commitmentDoors.change(system, await system.tokenFor(users()[profile]), "POST", `/${laidCommitment(caseId).id}/people/${linkId}/end`, undefined, { version });
}
const peopleIn = (reply: DoorReply) => (reply.body as unknown as { people: Link[] }).people;
const fieldOf = (reply: DoorReply) => [reply.status, (reply.body as { field?: string }).field];
/** A problem body without the request id, which differs for every request. */
const bodyOf = (reply: DoorReply) => { const { requestId: _requestId, ...rest } = reply.body as Record<string, unknown>; return rest; };

describe("T067 adding a person (FR-025)", () => {
  it("fr_025 a role of the matching side is saved, for an external and an internal person", async () => {
    const people = peopleOf(system);
    const roles = await rolesFor(system);
    for (const [person, role] of [[people.external, roles.stakeholder], [people.internal, roles.client]] as const) {
      const reply = await addTo("engagerOwner", "COM-OWN-ENGAGER", { person, role: role.id });
      expect(reply.status, reply.text).toBe(201);
      expect(commitmentContractErrors("CommitmentRecordView", reply.body)).toEqual([]);
      expect(peopleIn(reply).find((link) => link.person.id === person)?.role.id).toBe(role.id);
    }
  });

  it("fs_dm_04 a role of the other side, or a retired role, is refused naming people, and nothing is saved", async () => {
    const people = peopleOf(system);
    const roles = await rolesFor(system);
    expect(roles.retired, "the pack's retired role").toBeDefined();
    const before = storedState(system);
    expect(fieldOf(await addTo("lead", "COM-OWN-ENGAGER", { person: people.external, role: roles.client.id }))).toEqual([400, "people"]);
    expect(fieldOf(await addTo("lead", "COM-OWN-ENGAGER", { person: people.internal, role: roles.stakeholder.id }))).toEqual([400, "people"]);
    expect(fieldOf(await addTo("lead", "COM-OWN-ENGAGER", { person: people.external, role: roles.retired!.id }))).toEqual([400, "people"]);
    expect(storedState(system)).toBe(before);
  });

  it("bru_09 an old link in a retired role still shows on the page", async () => {
    const roles = await rolesFor(system);
    const token = await system.tokenFor(users().lead);
    const view = await pageOf(system, token, laidCommitment("COM-RETIRED-ROLE").id);
    // F-034's administration items add a second retired role, so "the" retired role is whichever the old link holds.
    expect(roles.retired).toBeDefined();
    expect(view.people.some((link) => link.role.retired)).toBe(true);
  });

  it("fs_adm_02 a hidden person and a missing one are refused with one body", async () => {
    const role = (await rolesFor(system)).stakeholder.id;
    const hidden = await addTo("engagerOwner", "COM-OWN-ENGAGER", { person: peopleOf(system).retail, role });
    const missing = await addTo("engagerOwner", "COM-OWN-ENGAGER", { person: randomUUID(), role });
    expect(fieldOf(hidden)).toEqual([400, "people"]);
    expect(bodyOf(hidden)).toEqual(bodyOf(missing));
  });

  it("fr_025 a removed commitment takes no link change", async () => {
    const role = (await rolesFor(system)).stakeholder.id;
    const before = storedState(system);
    expect(fieldOf(await addTo("lead", "COM-SOFTDEL", { person: peopleOf(system).external, role }))).toEqual([400, "state"]);
    expect(storedState(system)).toBe(before);
  });
});

describe("T067 who may, and ending (FR-025)", () => {
  async function addedByLead(caseId: string): Promise<Link> {
    const person = peopleOf(system).external;
    const reply = await addTo("lead", caseId, { person, role: (await rolesFor(system)).stakeholder.id });
    expect(reply.status, reply.text).toBe(201);
    return peopleIn(reply).find((link) => link.person.id === person)!;
  }

  it("fr_025 the engager who owns the commitment ends a link, which is kept as archived", async () => {
    const link = await addedByLead("COM-OWN-ENGAGER");
    const stored = system.records.readRows("srih_links").length;
    const reply = await endOn("engagerOwner", "COM-OWN-ENGAGER", link.linkId, link.version);
    expect(reply.status, reply.text).toBe(200);
    expect(peopleIn(reply).map((each) => each.linkId)).not.toContain(link.linkId);
    expect(system.records.readRows("srih_links")).toHaveLength(stored);
  });

  it("fs_acc_02 a user who may not update the commitment may neither add nor end, and nothing is saved", async () => {
    const link = await addedByLead("COM-OWN-ENGAGER");
    const role = (await rolesFor(system)).stakeholder.id;
    const before = storedState(system);
    for (const reply of [
      await addTo("execFull", "COM-OWN-ENGAGER", { person: peopleOf(system).external, role }),
      await endOn("execFull", "COM-OWN-ENGAGER", link.linkId, link.version),
    ]) expect([403, 404], reply.text).toContain(reply.status);
    expect(storedState(system)).toBe(before);
  });

  it("fr_025 another commitment's link is not ended through this one (404, one body), and a stale version is 412", async () => {
    const link = await addedByLead("COM-OWN-ENGAGER");
    const before = storedState(system);
    const elsewhere = await endOn("lead", "COM-OWN-SELEAD", link.linkId, link.version);
    expect(elsewhere.status, elsewhere.text).toBe(404);
    expect(bodyOf(elsewhere)).toEqual(bodyOf(await endOn("lead", "COM-OWN-SELEAD", randomUUID(), link.version)));
    expect((await endOn("lead", "COM-OWN-ENGAGER", link.linkId, "999999")).status).toBe(412);
    expect(storedState(system)).toBe(before);
  });

  it("fr_025 ending leaves the commitment's own version for its next change", async () => {
    const link = await addedByLead("COM-OWN-ENGAGER");
    expect((await endOn("lead", "COM-OWN-ENGAGER", link.linkId, link.version)).status).toBe(200);
    const token = await system.tokenFor(users().lead);
    expect(await versionOfCommitment(system, token, laidCommitment("COM-OWN-ENGAGER").id)).toBeTruthy();
  });
});
