// F-014 T015 (TS-04; FR-001, FR-002, FR-005, FR-022, FR-024, SC-001): the register's list and search doors on the
// started system, as each seeded user of the register answer key.
// - For each answer-key list query and filter, `listStakeholders` gives exactly the expected ids.
// - Archived records are left out by default and come back with `includeArchived` (FR-030 item 7).
// - Each card has name, title, organisation, status, last contact and primary owner, and is valid against the contract.
// - A person is found by name, organisation, position title, branch, work email and work phone.
// Every expected value comes from the register answer key or the records seed (FR-030, FR-031).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import {
  allCards, keyEntries, onRunDay, organisationOfPerson, registerContractErrors, registerDoors, seedRow, seedTable, userMayOpen, type Card,
  type StakeholderQuery,
} from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => {
  system = await startSystem({ write: () => undefined });
  // Every card is compared with the seed. On each quarter hour the scheduled pick-up starts the internal-people sync,
  // which adds people the seed does not hold, so a run that crossed one failed now and then.
  system.stopScheduledPickup();
}, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const tokens = new Map<string, string>();
async function tokenFor(hubUserId: string): Promise<string> {
  if (!tokens.has(hubUserId)) tokens.set(hubUserId, await system.tokenFor(hubUserId));
  return tokens.get(hubUserId)!;
}

const sorted = (ids: readonly string[]) => [...ids].sort();

describe("TS-04 the list door gives the key's ids (FR-001, FR-002)", () => {
  it("fr_001 for each answer-key list query and seeded user, the ids equal the expected ids", async () => {
    const entries = keyEntries().filter((entry) => entry.list !== undefined);
    expect(entries.length).toBeGreaterThan(0);
    for (const entry of entries) {
      const token = await tokenFor(entry.seededUser);
      for (const query of entry.list!) {
        const cards = await allCards(system, token, query.filter as StakeholderQuery);
        expect(sorted(cards.map((card) => card.id)), `${entry.caseId} ${entry.seededUser} ${JSON.stringify(query.filter)}`).toEqual(sorted(query.expected));
      }
    }
  }, 120_000);

  it("fr_022 an archived record is left out by default and listed with includeArchived when the user may open it", async () => {
    const entries = keyEntries().filter((entry) => entry.archive !== undefined);
    expect(entries.length).toBeGreaterThan(0);
    for (const entry of entries) {
      const token = await tokenFor(entry.seededUser);
      const kind = seedTable("contacts").some((row) => row.id === entry.archive!.id) ? "person" : "organisation";
      const byDefault = await allCards(system, token, { kind });
      const withArchived = await allCards(system, token, { kind, includeArchived: true });
      expect(byDefault.some((card) => card.id === entry.archive!.id), `${entry.caseId} default`).toBe(entry.archive!.inDefaultList);
      expect(withArchived.some((card) => card.id === entry.archive!.id), `${entry.caseId} includeArchived`).toBe(entry.archive!.inIncludeArchived);
      const archivedCard = withArchived.find((card) => card.id === entry.archive!.id);
      if (archivedCard) expect(archivedCard.archived).toBe(true);
    }
  }, 120_000);

  it("fr_024 the unverified flag is on the card of each answer-key unverified record the user may open", async () => {
    const entries = keyEntries().filter((entry) => entry.unverified !== undefined);
    expect(entries.length).toBeGreaterThan(0);
    for (const entry of entries) {
      const cards = await allCards(system, await tokenFor(entry.seededUser), {});
      const card = cards.find((candidate) => candidate.id === entry.unverified!.id);
      expect(card !== undefined, `${entry.caseId} ${entry.seededUser} listed`).toBe(entry.unverified!.badge);
      if (card) expect(card.unverified).toBe(true);
    }
  }, 120_000);

  it("fr_001 every card is valid against the contract and has name, title, organisation, status, last contact and primary owner", async () => {
    for (const user of [...new Set(keyEntries().map((entry) => entry.seededUser))]) {
      const reply = await registerDoors.listStakeholders(system, await tokenFor(user), { pageSize: 100 });
      expect(reply.status, user).toBe(200);
      expect(registerContractErrors("CardPage", reply.body), user).toEqual([]);
      for (const card of reply.body.cards as Card[]) {
        expect(card.displayName.length, card.id).toBeGreaterThan(0);
        for (const field of ["organisation", "lastContact", "primaryOwner"]) expect(Object.hasOwn(card, field), `${card.id} ${field}`).toBe(true);
        if (card.kind === "person") {
          expect(Object.hasOwn(card, "positionTitle"), `${card.id} positionTitle`).toBe(true);
          expect(card.personStatus, `${card.id} personStatus`).toMatch(/^(active|moved|left)$/);
        } else {
          expect(Object.hasOwn(card, "organisationStatus"), `${card.id} organisationStatus`).toBe(true);
        }
        // Only records the user may open are listed (FR-002).
        // The card is printed, so a record from somewhere unexpected can be recognised.
        expect(seedRow(card.id), `${user} was listed a card that is not in the seed: ${JSON.stringify(card)}`).toBeDefined();
        expect(userMayOpen(user, seedRow(card.id)!), `${user} may open ${card.id}`).toBe(true);
      }
    }
  }, 120_000);

  it("fr_003 a person's card shows the key's last contact", async () => {
    const entries = keyEntries().filter((entry) => entry.record?.found === true && seedTable("contacts").some((row) => row.id === entry.record!.id));
    expect(entries.length).toBeGreaterThan(0);
    for (const entry of entries) {
      const cards = await allCards(system, await tokenFor(entry.seededUser), { kind: "person", includeArchived: true });
      // The key's dates are at the pack's day T; the started store shows them moved to the run day.
      expect(cards.find((card) => card.id === entry.record!.id)?.lastContact, `${entry.caseId} ${entry.seededUser}`).toBe(onRunDay(entry.record!.lastContact));
    }
  }, 120_000);

  it("fr_014 a stakeholder with no primary owner has primaryOwner null on its card", async () => {
    const entry = keyEntries().find((candidate) => candidate.owners !== undefined && candidate.owners.primary === null)!;
    const cards = await allCards(system, await tokenFor(entry.seededUser), {});
    expect(cards.find((card) => card.id === entry.owners!.stakeholder)?.primaryOwner).toBeNull();
  }, 120_000);
});

describe("TS-04 the search door finds a person by each searched field (FR-001)", () => {
  /** A person the key's first user may open, with a title, a branch, a work email and an organisation. */
  function searchedPerson() {
    const user = keyEntries()[0].seededUser;
    const person = seedTable("contacts").find((row) => userMayOpen(user, row) && row.row.statecode !== 1
      && typeof row.row.jobtitle === "string" && typeof row.row.srih_branch === "string" && typeof row.row.emailaddress1 === "string"
      && userMayOpen(user, seedRow(organisationOfPerson(row))!));
    if (!person) throw new Error("The seed holds no searchable person for the key's first user.");
    return { user, person };
  }

  async function found(user: string, keyword: string, id: string): Promise<boolean> {
    const reply = await registerDoors.searchStakeholders(system, await tokenFor(user), { keyword: keyword.slice(0, 100), kind: "person" });
    expect(reply.status, keyword).toBe(200);
    expect(registerContractErrors("SearchPage", reply.body), keyword).toEqual([]);
    expect(reply.body.count, keyword).toBe(reply.body.cards.length);
    return (reply.body.cards as Card[]).some((card) => card.id === id);
  }

  it("fr_001 by full name", async () => {
    const { user, person } = searchedPerson();
    expect(await found(user, String(person.row.fullname), person.id)).toBe(true);
  });

  it("fr_001 by the name of the organisation it belongs to", async () => {
    const { user, person } = searchedPerson();
    expect(await found(user, String(seedRow(organisationOfPerson(person))!.row.name), person.id)).toBe(true);
  });

  it("fr_001 by position title", async () => {
    const { user, person } = searchedPerson();
    expect(await found(user, String(person.row.jobtitle), person.id)).toBe(true);
  });

  it("fr_001 by branch", async () => {
    const { user, person } = searchedPerson();
    expect(await found(user, String(person.row.srih_branch), person.id)).toBe(true);
  });

  it("fr_001 by work email", async () => {
    const { user, person } = searchedPerson();
    expect(await found(user, String(person.row.emailaddress1), person.id)).toBe(true);
  });

  it("fr_001 by work phone, for every person the pack gives a phone (D-001: none until a fictional range is recorded)", async () => {
    const user = keyEntries()[0].seededUser;
    const withPhone = seedTable("contacts").filter((row) => typeof row.row.telephone1 === "string" && userMayOpen(user, row) && row.row.statecode !== 1);
    for (const person of withPhone) expect(await found(user, String(person.row.telephone1), person.id), person.id).toBe(true);
  });

  it("fr_022 search leaves archived records out by default", async () => {
    const entry = keyEntries().find((candidate) => candidate.archive !== undefined && seedTable("contacts").some((row) => row.id === candidate.archive!.id))!;
    const person = seedRow(entry.archive!.id)!;
    expect(await found(entry.seededUser, String(person.row.fullname), person.id)).toBe(false);
  });
});
