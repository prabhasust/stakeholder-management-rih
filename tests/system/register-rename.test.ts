// F-014 T025 (TS-25; FR-021, NFR-DAT-06): renaming an organisation.
// - Every user who may open the pack's renamed unit sees its new name, `details.earlierName` and `nameChangedOn`.
// - A rename through `updateOrganisation` sets the earlier name and the date it changed (the Canberra date) in the same
//   store write as the new name.
// - No register view carries a `security` value.
// - CON-08's change history, read as the audit call context, has the rename with who, when and `name` earlier and new.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { allCards, registerDoors, seedTable, userMayOpen } from "../support/register-doors";
import { editorOf, getOrganisationTree, organisationNamed } from "../support/register-hierarchy";
import { auditedHistoryOf } from "../support/register-owners";
import { registerWrites, storedOrganisation, storeWrites } from "../support/register-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** Today's date in Canberra, as the hub dates a rename (FR-021). */
const canberraToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

/** Whether any object in a reply body has a property of this name, at any depth. */
function hasProperty(value: unknown, name: string): boolean {
  if (Array.isArray(value)) return value.some((item) => hasProperty(item, name));
  if (value === null || typeof value !== "object") return false;
  return Object.entries(value).some(([key, inner]) => key === name || hasProperty(inner, name));
}

describe("TS-25 the stored earlier name (FR-021)", () => {
  it("fr_021 every user who may open the renamed unit sees the new name, the earlier name and when it changed", async () => {
    const renamed = organisationNamed("Net Zero Precincts Section");
    expect(renamed.row.srih_earliername, "the pack's renamed unit").toBe("Sustainability Section");
    const users = seededUsers().map((user) => user.hubUserId).filter((user) => userMayOpen(user, renamed));
    expect(users.length).toBeGreaterThan(0);
    for (const user of users) {
      const reply = await registerDoors.getOrganisationRecord(system, await system.tokenFor(user), renamed.id);
      expect(reply.status, user).toBe(200);
      expect(reply.body.details.name, user).toBe("Net Zero Precincts Section");
      expect(reply.body.details.earlierName, user).toBe("Sustainability Section");
      expect(reply.body.details.nameChangedOn, user).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  }, 180_000);

  it("fr_021 a rename sets the earlier name and the Canberra date in the same write as the new name", async () => {
    const organisation = organisationNamed("Energy Policy Branch");
    const editor = editorOf(organisation)!;
    const token = await system.tokenFor(editor);
    const page = await registerDoors.getOrganisationRecord(system, token, organisation.id);
    const requestId = randomUUID();
    const newName = `Energy Policy and Transition Branch ${randomUUID().slice(0, 4)}`;
    const reply = await registerWrites.updateOrganisation(system, token, organisation.id, { name: newName }, { version: page.body.version, requestId });
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body.details.name).toBe(newName);
    expect(reply.body.details.earlierName).toBe("Energy Policy Branch");
    expect(reply.body.details.nameChangedOn).toBe(canberraToday());
    const stored = storedOrganisation(system, organisation.id)!;
    expect([stored.name, stored.earlierName]).toEqual([newName, "Energy Policy Branch"]);
    // One store write: the name, the earlier name and the date together.
    expect(storeWrites(system, [requestId])).toHaveLength(1);

    // The audit call context sees the rename: who, when, and the name earlier and new.
    const history = await auditedHistoryOf(system, "organisation", organisation.id);
    const rename = history.find((entry) => (entry.changes ?? []).some((change) => change.field === "name" && change.new === newName));
    expect(rename, "the rename in the change history").toBeDefined();
    expect(rename!.by).toBe(editor);
    expect(Date.parse(String(rename!.at))).not.toBeNaN();
    expect(rename!.changes!.find((change) => change.field === "name")!.earlier).toBe("Energy Policy Branch");
  });
});

describe("TS-25 no register view carries a security value (NFR-DAT-06)", () => {
  it("nfr_dat_06 the list, the page, the people list and the tree have no `security` property", async () => {
    const user = seededUsers().map((seeded) => seeded.hubUserId).find((candidate) => userMayOpen(candidate, organisationNamed("City and Environment Directorate")))!;
    const token = await system.tokenFor(user);
    const organisation = organisationNamed("City and Environment Directorate");
    const person = seedTable("contacts").find((row) => userMayOpen(user, row) && row.row.statecode !== 1)!;
    const bodies = [
      await allCards(system, token),
      (await registerDoors.getOrganisationRecord(system, token, organisation.id)).body,
      (await registerDoors.getPersonRecord(system, token, person.id)).body,
      (await registerDoors.listOrganisationPeople(system, token, organisation.id)).body,
      (await getOrganisationTree(system, token, organisation.id)).body,
    ];
    for (const [index, body] of bodies.entries()) expect(hasProperty(body, "security"), `view ${index}`).toBe(false);
    // `allCards` pages the whole register, which F-031 grew (pack 2.32.0); the default five seconds is too tight, the check is unchanged.
  }, 60_000);
});
