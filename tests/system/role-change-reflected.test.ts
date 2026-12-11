// T036 (TS-12; FR-013, FS-REG-04; answer key RL-ROLE-CHANGE): a role changed through F-016's form on a confirmed interaction shows in the lens
// at the next read. The key's "before" step lists the interaction under the Regulator lens for a person; the key's "after" step (the link
// changed to Owner) does not. The change is made through `updateInteraction` as the interaction's owner, and the lens read afterwards equals
// the key's "after" step, with the key's "before" read equal before the change.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { roleLensKey } from "../helpers/role-lens-key";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { interactionDoors, type TimelineEntryReply } from "../support/interaction-doors";
import { activeRole, interactionWrites, internalPersonOf, storedInteraction, storedLinksOf, versionSeenBy } from "../support/interaction-writes";
import { hubIdOfItem, hubIdOfRole, lensOfChoice } from "../support/role-lens-ids";
import { userOfProfile } from "../support/role-lens-doors";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

describe("TS-12 a changed role shows in the lens at the next read (FR-013)", () => {
  it("fr_013 before the change the lens lists what the key's before step says; after it, what the after step says", async () => {
    const steps = roleLensKey().entries.filter((entry) => entry.caseKey === "RL-ROLE-CHANGE");
    const before = steps.find((entry) => entry.step === "before")!.surfaces![0];
    const after = steps.find((entry) => entry.step === "after")!.surfaces![0];
    const user = userOfProfile("network-cleared");
    const token = await system.tokenFor(user);
    const read = async () => {
      const reply = await interactionDoors.getTimeline(system, token, { recordType: "person", recordId: hubIdOfItem(before.subject!), pageSize: 100, lens: lensOfChoice(before.choice) });
      if (reply.status !== 200) throw new Error(`getTimeline answered ${reply.status}: ${reply.text}`);
      return (reply.body.entries as TimelineEntryReply[]).filter((entry) => entry.kind === "interaction").map((entry) => entry.id).sort();
    };

    expect(await read(), "before").toEqual(before.listed.map(hubIdOfItem).sort());

    // The interaction that leaves the Regulator lens: listed before, not after.
    const changedItem = before.listed.find((item) => !after.listed.includes(item));
    expect(changedItem, "the key's steps differ by one interaction").toBeDefined();
    const id = hubIdOfItem(changedItem!);
    const owner = String(storedInteraction(system, id)?.responsiblePerson);
    const regulator = hubIdOfRole(before.choice.externalRole!);
    const links = storedLinksOf(system, id).filter((link) => link.state !== "archived" && typeof link.role === "string");
    const people = links.map((link) => ({ person: String(link.person), role: link.role === regulator ? hubIdOfRole("Owner") : String(link.role) }));
    // The pack's interaction links two stakeholders and no internal person, so a change of it must still meet the confirm rule (FR-021):
    // one internal person is added with the change. Only a Regulator link of a stakeholder matters to the lens, so the key's steps are unchanged.
    if (!links.some((link) => link.person === internalPersonOf(owner).id)) people.push({ person: internalPersonOf(owner).id, role: activeRole("client").id });
    const reply = await interactionWrites.update(system, await system.tokenFor(owner), id, { people }, { version: await versionSeenBy(system, owner, id) });
    expect(reply.status, reply.text).toBe(200);

    expect(await read(), "after").toEqual(after.listed.map(hubIdOfItem).sort());
  }, 120_000);
});
