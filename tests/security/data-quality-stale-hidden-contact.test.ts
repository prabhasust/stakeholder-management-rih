// F-031 T052 (TS-16; FR-008, FS-ACC-03): "stale" is worked out per viewer, from the contact that viewer may open. For DQ-STALE-HIDDEN-CONTACT,
// whose only recent confirmed interaction is restricted, a user who may open the person but not that interaction sees "no confirmed
// contact in 60 days" and learns nothing of the interaction; a user who may open it sees no flag. An organisation's flag follows the
// roll-up for each viewer, as F-014's own last contact for that viewer does.
// In the seed every user who may open this person may also open its interaction, so the key holds no flag for the other kind of viewer.
// The test makes that viewer: it moves the interaction to the other team scope in the records mock (no door or rule), and each user's
// right to open it is then worked out again from F-006's rule (the access answer key's own function), not from the hub's code.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { userSeesRecord } from "../../data/synthetic/access-answer-key";
import { scopeOptionOf } from "../../mocks/record-store/columns";
import { addDaysTo, canberraDateOf } from "../../packages/commitment-rules/canberra-date";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { dataQualityKey, keyCase, keyUser } from "../support/data-quality-key";
import { readQuality } from "../support/data-quality-steward";
import { registerDoors, seedRow, seedTable, sweepProfilePath, userMayOpen, hubUser } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const hidden = () => keyCase("DQ-STALE-HIDDEN-CONTACT");
const aliases = () => Object.keys(dataQualityKey().users);

/** The interactions the hidden-contact person is linked to, from the seed. */
function interactionsOfHiddenPerson() {
  const links = seedTable("srih_links").filter((link) => link.row._srih_person_value === hidden().recordId);
  return links.map((link) => seedRow(String(link.row._srih_artefact_value))!).filter((row) => row !== undefined);
}

type Scope = "network" | "retail-facing";
const OTHER_SCOPE: Record<string, Scope> = { network: "retail-facing", "retail-facing": "network" };

describe("TS-16 the stale flag follows the contact the viewer may open (FR-008)", () => {
  it("fr_008 the hidden-contact person is linked only to restricted interactions, as the case says", () => {
    const interactions = interactionsOfHiddenPerson();
    expect(interactions.length).toBeGreaterThan(0);
    for (const interaction of interactions) expect(interaction.record.sensitivity).toBe("restricted");
  });

  it("fr_008 as seeded, each user who may open the person may open its interaction too, sees no flag, and equals the key", async () => {
    const person = seedRow(hidden().recordId)!;
    let seen = 0;
    for (const alias of aliases()) {
      const user = keyUser(alias);
      const reply = await readQuality(system, await system.tokenFor(user), "person", hidden().recordId);
      if (!userMayOpen(user, person)) {
        expect(reply.status, `${alias} may not open the person`).toBe(404);
        continue;
      }
      expect(reply.status, `${alias}: ${reply.text}`).toBe(200);
      const keyed = dataQualityKey().recordFlags.find((flag) => flag.caseId === "DQ-STALE-HIDDEN-CONTACT" && flag.user === alias);
      // The key holds a flag for some users only; one it does not hold is not compared here.
      if (keyed === undefined) continue;
      expect(keyed.visible, `${alias} is visible in the key`).toBe(true);
      expect(reply.body.staleReasons, `${alias}`).toEqual(keyed.staleReasons);
      seen += 1;
    }
    expect(seen, "users who may open the person").toBeGreaterThan(0);
  }, 300_000);
});

describe("TS-16 a viewer who may open the person but not its interaction (FR-008)", () => {
  /** Moves the person's interactions to the other scope; each user's right to open them is then judged by F-006's rule. */
  function moveInteractions(): Array<{ id: string; scope: Scope }> {
    return interactionsOfHiddenPerson().map((interaction) => {
      const scope = OTHER_SCOPE[String(interaction.record.scope)];
      system.records.changeRow("srih_interactions", interaction.id, { srih_scope: scopeOptionOf(scope) });
      return { id: interaction.id, scope };
    });
  }
  const mayOpenMoved = (user: string, moved: Array<{ id: string; scope: Scope }>) =>
    moved.some((interaction) => userSeesRecord(hubUser(user), "srih_interactions", interaction.scope, "restricted"));

  it("fr_008 each user who may open the person sees no flag when they may open the interaction and no-contact when they may not; the rest see 404", async () => {
    const moved = moveInteractions();
    try {
      const person = seedRow(hidden().recordId)!;
      let seesNoContact = 0;
      let seesNoFlag = 0;
      for (const alias of aliases()) {
        const user = keyUser(alias);
        const reply = await readQuality(system, await system.tokenFor(user), "person", hidden().recordId);
        if (!userMayOpen(user, person)) {
          expect(reply.status, `${alias} may not open the person`).toBe(404);
          continue;
        }
        expect(reply.status, `${alias}: ${reply.text}`).toBe(200);
        const mayOpenContact = mayOpenMoved(user, moved);
        expect(reply.body.staleReasons, `${alias} ${mayOpenContact ? "may" : "may not"} open the interaction`).toEqual(mayOpenContact ? [] : ["no-contact"]);
        if (mayOpenContact) seesNoFlag += 1; else seesNoContact += 1;
      }
      expect(seesNoFlag, "a user who may open the contact sees no flag").toBeGreaterThan(0);
      expect(seesNoContact, "a user who may open the person and not the contact sees no-contact").toBeGreaterThan(0);
    } finally {
      system.records.reset();
    }
  }, 300_000);

  it("fr_008 what that viewer is told carries nothing of the interaction: no id, subject or date", async () => {
    const interactions = interactionsOfHiddenPerson();
    const moved = moveInteractions();
    try {
      const person = seedRow(hidden().recordId)!;
      const viewer = aliases().map(keyUser).find((user) => userMayOpen(user, person) && !mayOpenMoved(user, moved));
      expect(viewer, "a user who may open the person but not its interaction").toBeDefined();
      const reply = await readQuality(system, await system.tokenFor(viewer!), "person", hidden().recordId);
      expect(reply.status).toBe(200);
      for (const interaction of interactions) {
        expect(reply.text).not.toContain(interaction.id);
        expect(reply.text).not.toContain(String(interaction.row.srih_subject));
        expect(reply.text).not.toContain(String(interaction.row.srih_occurredat).slice(0, 10));
      }
    } finally {
      system.records.reset();
    }
  }, 60_000);
});

describe("TS-16 an organisation's flag follows the roll-up for each viewer (FR-008)", () => {
  it("fr_008 for the organisation of the hidden-contact person, each viewer's flag equals F-014's last contact for that viewer", async () => {
    const organisationId = String(seedRow(hidden().recordId)!.row._parentcustomerid_value);
    const organisation = seedRow(organisationId)!;
    const oldest = addDaysTo(canberraDateOf(new Date()), -60);
    let compared = 0;
    for (const alias of aliases()) {
      const user = keyUser(alias);
      const token = await system.tokenFor(user);
      const flag = await readQuality(system, token, "organisation", organisationId);
      if (!userMayOpen(user, organisation)) {
        expect(flag.status, `${alias} may not open the organisation`).toBe(404);
        continue;
      }
      const page = await registerDoors.getOrganisationRecord(system, token, organisationId);
      expect(page.status, `${alias}: ${page.text}`).toBe(200);
      expect(flag.status, `${alias}: ${flag.text}`).toBe(200);
      const expectStale = page.body.lastContact === null || page.body.lastContact < oldest;
      expect(flag.body.staleReasons, `${alias} last contact ${page.body.lastContact}`).toEqual(expectStale ? ["no-contact"] : []);
      compared += 1;
    }
    expect(compared, "viewers compared").toBeGreaterThan(0);
  }, 300_000);

  it("fr_008 after the hidden contact's interaction is moved out of a viewer's sight, that viewer's flag on the organisation follows F-014's page for them", async () => {
    const person = seedRow(hidden().recordId)!;
    const organisationId = String(person.row._parentcustomerid_value);
    const organisation = seedRow(organisationId)!;
    const oldest = addDaysTo(canberraDateOf(new Date()), -60);
    for (const interaction of interactionsOfHiddenPerson()) {
      system.records.changeRow("srih_interactions", interaction.id, { srih_scope: scopeOptionOf(OTHER_SCOPE[String(interaction.record.scope)]) });
    }
    try {
      let compared = 0;
      for (const alias of aliases()) {
        const user = keyUser(alias);
        if (!userMayOpen(user, organisation)) continue;
        const token = await system.tokenFor(user);
        const page = await registerDoors.getOrganisationRecord(system, token, organisationId);
        const flag = await readQuality(system, token, "organisation", organisationId);
        expect([page.status, flag.status], alias).toEqual([200, 200]);
        const expectStale = page.body.lastContact === null || page.body.lastContact < oldest;
        expect(flag.body.staleReasons, `${alias} last contact ${page.body.lastContact}`).toEqual(expectStale ? ["no-contact"] : []);
        compared += 1;
      }
      expect(compared).toBeGreaterThan(0);
    } finally {
      system.records.reset();
    }
  }, 300_000);
});
