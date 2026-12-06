// F-014 T015 (TS-07; FR-004, FR-021, A-06, NFR-001): `getOrganisationRecord` and `listOrganisationPeople` on the
// started system, as each seeded user of the register answer key.
// - The page's linked lists and last contact equal the key, over its people and its visible units' people.
// - `rollUpComplete` is true for every Local pack organisation; there is no `rolesSeen` property.
// - The stored earlier name of a renamed unit is shown (FR-021).
// - The people list holds the people of the organisation and of each visible unit below it, each with its unit.
//   ASSUMPTION: the register answer key has no people-list field, so the expected list is worked out here from the
//   records seed under F-006's rule, as the key generator works out every other expectation.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import {
  allOrganisationPeople, isArchived, keyEntries, onRunDay, organisationOfPerson, problemWithoutRequestId, registerContractErrors,
  registerDoors, seedTable, userMayOpen,
} from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const isOrganisation = (id: string) => seedTable("accounts").some((row) => row.id === id);
const organisationEntries = () => keyEntries().filter((entry) => entry.record !== undefined && isOrganisation(entry.record.id));

/** Every organisation below one that the user may open, at any depth (the store's `Under`, as the user). */
function visibleBelow(user: string, organisationId: string): string[] {
  const below = (id: string): string[] => seedTable("accounts").filter((row) => row.row._parentaccountid_value === id)
    .flatMap((child) => [child.id, ...below(child.id)]);
  return below(organisationId).filter((id) => userMayOpen(user, seedTable("accounts").find((row) => row.id === id)!));
}

describe("TS-07 the organisation page (FR-004)", () => {
  it("fr_004 the key holds organisation records to compare", () => {
    expect(organisationEntries().filter((entry) => entry.record!.found !== false).length).toBeGreaterThan(0);
  });

  it("fr_004 for each key organisation and seeded user, the page is valid and its roll-up equals the key", async () => {
    for (const entry of organisationEntries().filter((candidate) => candidate.record!.found !== false)) {
      const label = `${entry.caseId} ${entry.seededUser}`;
      const reply = await registerDoors.getOrganisationRecord(system, await system.tokenFor(entry.seededUser), entry.record!.id);
      expect(reply.status, label).toBe(200);
      expect(registerContractErrors("OrganisationRecordView", reply.body), label).toEqual([]);
      const page = reply.body;
      // The key's dates are at the pack's day T; the started store shows them moved to the run day.
      expect(page.lastContact, `${label} lastContact`).toBe(onRunDay(entry.record!.lastContact));
      for (const list of ["commitments", "issues", "risks", "documents"] as const) {
        expect((page.linked[list] as Array<{ id: string }>).map((row) => row.id).sort(), `${label} ${list}`).toEqual([...entry.record![list]].sort());
      }
      expect(page.rollUpComplete, `${label} rollUpComplete`).toBe(true);
      expect(Object.hasOwn(page, "rolesSeen"), `${label} rolesSeen`).toBe(false);
      expect(page.details.earlierName, `${label} earlierName`).toBe(entry.record!.earlierName ?? null);
      if (entry.record!.earlierName) expect(page.details.nameChangedOn, `${label} nameChangedOn`).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  }, 120_000);

  it("fr_004 rollUpComplete is true for every Local pack organisation a key user may open", async () => {
    const user = organisationEntries()[0].seededUser;
    const token = await system.tokenFor(user);
    for (const organisation of seedTable("accounts").filter((row) => userMayOpen(user, row))) {
      const reply = await registerDoors.getOrganisationRecord(system, token, organisation.id);
      expect(reply.status, organisation.id).toBe(200);
      expect(reply.body.rollUpComplete, organisation.id).toBe(true);
    }
  }, 120_000);

  it("fs_acc_04 an organisation the user may not open is the same 404 as a random id", async () => {
    const user = organisationEntries()[0].seededUser;
    const hidden = seedTable("accounts").find((row) => !userMayOpen(user, row));
    expect(hidden, "a seeded organisation the user may not open").toBeDefined();
    const token = await system.tokenFor(user);
    const refused = await registerDoors.getOrganisationRecord(system, token, hidden!.id);
    const missing = await registerDoors.getOrganisationRecord(system, token, randomUUID());
    expect(refused.status).toBe(404);
    expect(problemWithoutRequestId(refused)).toEqual(problemWithoutRequestId(missing));
  });
});

describe("TS-07 the organisation's people (FR-004, A-06)", () => {
  it("fr_004 the people list holds the people of the organisation and its visible units, each with its unit", async () => {
    for (const entry of organisationEntries().filter((candidate) => candidate.record!.found !== false)) {
      const label = `${entry.caseId} ${entry.seededUser}`;
      const organisations = [entry.record!.id, ...visibleBelow(entry.seededUser, entry.record!.id)];
      const expected = seedTable("contacts")
        .filter((row) => organisations.includes(organisationOfPerson(row)) && userMayOpen(entry.seededUser, row) && !isArchived(row))
        .map((row) => row.id).sort();
      const cards = await allOrganisationPeople(system, await system.tokenFor(entry.seededUser), entry.record!.id);
      expect(cards.map((card) => card.id).sort(), label).toEqual(expected);
      for (const card of cards) {
        expect(card.kind, label).toBe("person");
        const unit = organisationOfPerson(seedTable("contacts").find((row) => row.id === card.id)!);
        expect(card.organisation?.id, `${label} ${card.id} unit`).toBe(unit);
      }
    }
  }, 120_000);

  it("fr_004 each page of the people list is valid against the contract", async () => {
    const entry = organisationEntries().find((candidate) => candidate.record!.found !== false)!;
    const reply = await registerDoors.listOrganisationPeople(system, await system.tokenFor(entry.seededUser), entry.record!.id);
    expect(reply.status).toBe(200);
    expect(registerContractErrors("CardPage", reply.body)).toEqual([]);
  });
});
