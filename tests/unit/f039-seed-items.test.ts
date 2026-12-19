// T-SEED-01, T-SEED-02, T-SEED-05 (F-039 FR-028 to FR-031; SIM-DAT-01, SIM-DAT-03; SYN-SAF-03, SYN-SAF-04, SYN-SAF-10,
// SYN-TIM-01, SYN-SEED-02, SYN-CHK-19). The seeds are opened and their items counted against data-model section 8,
// not against what the generator says it made.
import "../support/offline-setup";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { F039_SUBMISSION_TEMPLATES } from "../../data/synthetic/f039-items";
import { builtLocalPack } from "../helpers/built-local-pack";

interface SeedRecord {
  itemId: string;
  kind?: string;
  scope: string;
  sensitivity: string;
  responsiblePersonId: string;
  permittedViewers: string[];
  seedViewers: string[];
  dateOffset: number;
  simulatedMarking: boolean;
  realInterfaceForm: Record<string, unknown>;
  mockSeedForm: Record<string, unknown>;
}

const readSeed = (name: string) => JSON.parse(readFileSync(`data/synthetic/seeds/${name}.json`, "utf8")) as { records: SeedRecord[] };
const isFixture = (record: SeedRecord) => typeof record.mockSeedForm.faultFixtureId === "string";
const itemsOf = (name: string) => readSeed(name).records.filter((record) => !isFixture(record));
const fixturesOf = (name: string) => readSeed(name).records.filter(isFixture);

const built = builtLocalPack();
const cast = built.pack.syntheticPersons;
const seededHubUserIds = new Set(built.access.seededHubUsersFile.seededHubUsers.map((user) => user.hubUserId));
const SERVICE_VIEWER = "SERVICE-CON-21";

describe("t_seed_01 sys-015: Dynamics 365 accounts and contacts (FR-028, FR-029)", () => {
  const accounts = itemsOf("sys-015").filter((record) => record.kind === "dynamics-account");
  const contacts = itemsOf("sys-015").filter((record) => record.kind === "dynamics-contact");

  it("holds exactly 10 accounts, 40 contacts and 2 fault fixtures, and nothing else", () => {
    expect(accounts).toHaveLength(10);
    expect(contacts).toHaveLength(40);
    expect(fixturesOf("sys-015")).toHaveLength(2);
    expect(readSeed("sys-015").records).toHaveLength(52);
  });

  it("holds one account for each stakeholder organisation, never ORG-ACT or ORG-EVO", () => {
    const names = accounts.map((record) => record.realInterfaceForm.name);
    const expected = built.pack.organisations.filter((organisation) => organisation.isStakeholderOrganisation).map((organisation) => organisation.officialName);
    expect(expected).toHaveLength(10);
    expect([...names].sort()).toEqual([...expected].sort());
  });

  it("holds one contact for each of the 40 government people in the cast, and every contact belongs to one of the accounts", () => {
    const government = cast.filter((person) => person.personKind === "government").map((person) => person.personId);
    expect(government).toHaveLength(40);
    expect(contacts.map((record) => record.mockSeedForm.personId).sort()).toEqual([...government].sort());
    const accountIds = new Set(accounts.map((record) => record.realInterfaceForm.accountid));
    for (const contact of contacts) expect(accountIds.has(contact.realInterfaceForm._parentcustomerid_value)).toBe(true);
  });

  it("holds exactly 2 out-of-date titles: a contact whose job title is not the cast's current position (DSB-03)", () => {
    const outOfDate = contacts.filter((contact) => {
      const person = cast.find((candidate) => candidate.personId === contact.mockSeedForm.personId);
      return person !== undefined && contact.realInterfaceForm.jobtitle !== person.position;
    });
    expect(outOfDate).toHaveLength(2);
  });

  it("holds exactly 2 access plants (DSB-04): network, sensitive; every other contact and account is network, general", () => {
    const planted = contacts.filter((contact) => contact.sensitivity === "sensitive");
    expect(planted).toHaveLength(2);
    for (const record of [...accounts, ...contacts.filter((contact) => contact.sensitivity !== "sensitive")]) {
      expect([record.scope, record.sensitivity]).toEqual(["network", "general"]);
    }
    for (const plant of planted) expect(plant.scope).toBe("network");
  });

  it("gives a contact only the columns of the real interface form, with the work email at an .example address", () => {
    for (const contact of contacts) {
      expect(Object.keys(contact.realInterfaceForm).every((name) => ["contactid", "fullname", "jobtitle", "emailaddress1", "telephone1", "_parentcustomerid_value"].includes(name))).toBe(true);
      expect(String(contact.realInterfaceForm.emailaddress1)).toMatch(/@[a-z0-9-]+\.example$/);
    }
  });
});

describe("t_seed_01 sys-024: Power App calls (FR-029; PCB-01)", () => {
  const calls = itemsOf("sys-024").filter((record) => record.kind === "power-app-call");

  it("holds exactly 20 calls and 2 fault fixtures", () => {
    expect(calls).toHaveLength(20);
    expect(fixturesOf("sys-024")).toHaveLength(2);
    expect(readSeed("sys-024").records).toHaveLength(22);
  });

  it("holds 5 calls for each of the four offered actions", () => {
    const counts: Record<string, number> = {};
    for (const call of calls) counts[String(call.realInterfaceForm.actionId)] = (counts[String(call.realInterfaceForm.actionId)] ?? 0) + 1;
    expect(counts).toEqual({ "list-stakeholders": 5, "read-person": 5, "read-organisation": 5, "list-organisation-people": 5 });
  });

  it("holds at least 4 calls by a user whose role does not grant view (SEED-USER-006), the rest by SEED-USER-001 to 005", () => {
    const aliases = calls.map((call) => String(call.realInterfaceForm.userAlias));
    expect(aliases.filter((alias) => alias === "SEED-USER-006").length).toBeGreaterThanOrEqual(4);
    for (const alias of aliases) expect(["SEED-USER-001", "SEED-USER-002", "SEED-USER-003", "SEED-USER-004", "SEED-USER-005", "SEED-USER-006"]).toContain(alias);
  });

  it("is hub-wide and general, and each call's responsible person is the calling user", () => {
    const hubUserOf = new Map(built.access.aliases.map((alias) => [alias.aliasId, alias.hubUserId]));
    for (const call of calls) {
      expect([call.scope, call.sensitivity]).toEqual(["hub-wide", "general"]);
      expect(call.responsiblePersonId).toBe(hubUserOf.get(String(call.realInterfaceForm.userAlias)));
    }
  });
});

describe("t_seed_01 sys-019: portal submissions (FR-029; PSB-01, PSB-02)", () => {
  const submissions = itemsOf("sys-019").filter((record) => record.kind === "portal-submission");

  it("holds exactly 30 submissions and 2 fault fixtures", () => {
    expect(submissions).toHaveLength(30);
    expect(fixturesOf("sys-019")).toHaveLength(2);
    expect(readSeed("sys-019").records).toHaveLength(32);
  });

  it("comes one each from the first 30 government people, to the open consultation PACK-ITEM-730001", () => {
    const first30 = cast.filter((person) => person.personKind === "government").slice(0, 30).map((person) => person.personId);
    expect(submissions.map((record) => record.mockSeedForm.personId)).toEqual(first30);
    for (const submission of submissions) expect(submission.realInterfaceForm.srih_consultationreference).toBe("PACK-ITEM-730001");
  });

  it("uses only the six procedural templates, so no decision, price, date or position is stated as fact (SYN-SAF-03, SYN-SAF-04)", () => {
    expect(F039_SUBMISSION_TEMPLATES).toHaveLength(6);
    for (const submission of submissions) expect(F039_SUBMISSION_TEMPLATES).toContain(submission.realInterfaceForm.srih_submissiontext);
  });

  it("is hub-wide and general, viewed by the CON-21 service identity only", () => {
    for (const submission of submissions) {
      expect([submission.scope, submission.sensitivity, submission.seedViewers]).toEqual(["hub-wide", "general", [SERVICE_VIEWER]]);
    }
  });
});

describe("t_seed_02 every item of the three seeds (FR-028, FR-031; SYN-SEED-02, SYN-TIM-01, SYN-CHK-19)", () => {
  const all = ["sys-015", "sys-019", "sys-024"].flatMap(itemsOf);

  it("carries scope, sensitivity, a responsible person, viewers, an integer date offset and the simulated-data marking", () => {
    expect(all).toHaveLength(10 + 40 + 20 + 30);
    for (const item of all) {
      expect(["network", "hub-wide"]).toContain(item.scope);
      expect(["general", "sensitive"]).toContain(item.sensitivity);
      expect(item.responsiblePersonId.length).toBeGreaterThan(0);
      // permittedViewers is the pack item's own (the two personas); seedViewers is who the mock lets read it.
      expect(item.permittedViewers).toEqual(["MOCK-READONLY-PERSONA", "MOCK-TEST-PERSONA"]);
      expect(item.seedViewers.length).toBeGreaterThan(0);
      expect(Number.isInteger(item.dateOffset)).toBe(true);
      expect(item.simulatedMarking).toBe(true);
    }
  });

  it("names only seeded users or the CON-21 service identity as viewers", () => {
    for (const item of all) {
      for (const viewer of item.seedViewers) expect(seededHubUserIds.has(viewer) || viewer === SERVICE_VIEWER).toBe(true);
    }
  });

  it("holds no restricted item and no opinion field (FR-029)", () => {
    for (const item of all) {
      expect(item.sensitivity).not.toBe("restricted");
      expect(JSON.stringify(item)).not.toMatch(/opinion|sentiment":"/i);
    }
  });

  it("leaves the fault fixtures out of every count and gives each one the marking (FR-031)", () => {
    const fixtures = ["sys-015", "sys-019", "sys-024"].flatMap(fixturesOf);
    expect(fixtures.map((fixture) => fixture.itemId).sort()).toEqual([
      "FAULT-SYS-015-DUPLICATE", "FAULT-SYS-015-MALFORMED", "FAULT-SYS-019-DUPLICATE", "FAULT-SYS-019-MALFORMED",
      "FAULT-SYS-024-DUPLICATE", "FAULT-SYS-024-MALFORMED",
    ]);
    for (const fixture of fixtures) expect(fixture.simulatedMarking).toBe(true);
  });
});

describe("t_seed_05 every contact and submitter is a person in the cast, and no name is invented", () => {
  it("names a cast person for every contact and every submission", () => {
    const castIds = new Set(cast.map((person) => person.personId));
    for (const record of [...itemsOf("sys-015").filter((item) => item.kind === "dynamics-contact"), ...itemsOf("sys-019")]) {
      expect(castIds.has(String(record.mockSeedForm.personId))).toBe(true);
    }
  });
});
