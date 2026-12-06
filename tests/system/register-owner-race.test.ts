// F-014 T020 (TS-16; FR-012, Story 3 sc. 3, SC-003, ADR-F014-02): two primary-owner changes at the same moment on the
// started system. Both send the same version (If-Match). Exactly one succeeds; the other is 412 and writes nothing, so
// the stakeholder has exactly one current primary owner after, and it is the winner's.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { isArchived, seedTable, sweepProfilePath, userMayOpen } from "../support/register-doors";
import { factsOfSeed, mayDo, storedPerson } from "../support/register-writes";
import { currentPrimaries, ownerDoors, ownersWhoMayOpen, pageOf, storedAssignmentsOf, usersWithRoles } from "../support/register-owners";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

describe("TS-16 two primary-owner changes at once (FR-012, SC-003)", () => {
  it("sc_003 one gets 200 and the other 412; exactly one current primary after, the winner's; the loser's change is absent", async () => {
    const lead = usersWithRoles(["se_lead"])[0];
    const token = await system.tokenFor(lead);
    const person = seedTable("contacts").find((row) => !isArchived(row) && row.row.srih_persontype !== "internal"
      && userMayOpen(lead, row) && mayDo(lead, "edit", factsOfSeed(row)))!;
    const page = await pageOf(system, token, person);
    expect(page.status, page.text).toBe(200);
    // Two users with no assignment on the person yet, so any stored row naming one of them is from this test.
    const assigned = (await storedAssignmentsOf(system, lead, person.id)).map((row) => String(row.internalUser));
    const [first, second] = ownersWhoMayOpen(person, [lead, ...assigned]);

    const replies = await Promise.all([
      ownerDoors.changePrimaryOwner(system, token, "people", person.id, first, { version: page.body.version }),
      ownerDoors.changePrimaryOwner(system, token, "people", person.id, second, { version: page.body.version }),
    ]);
    expect(replies.map((reply) => reply.status).sort(), replies.map((reply) => reply.text).join("\n")).toEqual([200, 412]);
    const loser = replies.find((reply) => reply.status === 412)!;
    expect(loser.body.type).toBe("urn:srih:problem:conflict");
    const winner = replies[0].status === 200 ? first : second;
    const loserUser = winner === first ? second : first;

    const primaries = currentPrimaries(await storedAssignmentsOf(system, lead, person.id));
    expect(primaries.map((row) => row.internalUser)).toEqual([winner]);
    expect((await storedAssignmentsOf(system, lead, person.id)).some((row) => row.internalUser === loserUser)).toBe(false);
    expect(storedPerson(system, person.id)!.responsiblePerson).toBe(winner);
  });
});
