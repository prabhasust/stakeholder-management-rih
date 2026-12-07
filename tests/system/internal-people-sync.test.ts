// F-014 T030 (TS-31; FR-023, FR-029, DEC-F014-15; IPS-01 to IPS-03; FS-REG-05, FS-DM-09): the internal-people sync on the
// started system.
// - After a run, each hub user account of the identity seed has exactly one internal person equal to the answer key:
//   hub-wide, general, the directory fields only, the account as its responsible person, no owners.
// - After the key's title change and a second run the new title shows; a second run with no change adds no person and no
//   history entry.
// - Every seeded user who may view business records finds each internal person; one who may not, does not.
// - Not run at start (NFR-INT-09): the store holds no internal person before the first run.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { accountsOfKind, internalPeopleInStore, keyInternalPeople } from "../support/internal-people-store";
import { auditedHistoryOf } from "../support/register-owners";

let system: StartedSystem;
/** The internal people the store holds before any run: the two F-005 seeded (PACK-PER-007 and -008; T014 assumption). */
let seededBeforeAnyRun: Awaited<ReturnType<typeof internalPeopleInStore>>;
beforeAll(async () => {
  system = await startSystem({ write: () => undefined });
  seededBeforeAnyRun = await internalPeopleInStore(system);
}, 120_000);
const wasSeeded = (id: string) => seededBeforeAnyRun.some((person) => person.id === id);
afterAll(async () => { await system?.stop(); }, 60_000);

const hubAccounts = () => accountsOfKind("hub_user_active");

describe("TS-31 the sync writes one internal person per hub user account (FR-023, FR-029)", () => {
  it("nfr_int_09 the sync is not run at start: only the seeded internal people exist before the first run", () => {
    expect(seededBeforeAnyRun.length).toBeGreaterThan(0);
    for (const person of seededBeforeAnyRun) expect(person.row.srih_source, "written by the pack, not by the sync").toBe("synthetic pack");
  });

  it("fr_023 one run: each hub user account has exactly one internal person equal to the key", async () => {
    const result = await system.runInternalPeopleSync();
    expect(result.kind).toBe("succeeded");
    expect(result).toMatchObject({ written: hubAccounts().length, failed: 0 });

    const stored = await internalPeopleInStore(system);
    expect(stored).toHaveLength(hubAccounts().length);
    for (const account of hubAccounts()) {
      const mine = stored.filter((person) => person.hubUser === account.id);
      expect(mine, `one for ${account.id}`).toHaveLength(1);
      const keyed = keyInternalPeople().find((entry) => entry.internalPerson.hubUser === account.id && entry.caseId !== undefined && entry.internalPerson.afterDirectoryChange === undefined)!;
      expect(keyed, "the key has an entry for the account").toBeDefined();
      const { fields, scope, sensitivity, responsiblePerson, owners } = keyed.internalPerson;
      const { row } = mine[0];
      expect({ givenName: row.firstname, familyName: row.lastname, positionTitle: row.jobtitle, workEmail: row.emailaddress1, ...(fields.branch ? { branch: row.srih_branch } : {}) }).toEqual(fields);
      expect(row.telephone1 ?? undefined, "work phone from businessPhones[0]").toBe(account.businessPhones?.[0]);
      expect(row._srih_responsibleperson_value).toBe(responsiblePerson);
      // A seeded person keeps its own source and scope: the upsert changes the directory fields only (RS-18).
      if (wasSeeded(mine[0].id)) continue;
      expect(row.srih_source).toBe("directory");
      expect(row.srih_verified).toBe(true);
      expect([scope, sensitivity, owners]).toEqual(["hub-wide", "general", 0]);
    }
  });

  it("fr_023 an internal person's page has a responsible person and no owners", async () => {
    const [person] = (await internalPeopleInStore(system));
    const lead = await system.tokenFor("SEED-USER-004");
    const reply = await callBackend(system, lead, "GET", `/api/v1/register/people/${person.id}`);
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body.owners, "no owners section").toBeUndefined();
    expect(reply.body.responsiblePerson).toBeDefined();
    expect(reply.body.details.personType).toBe("internal");
  });

  it("dec_f014_15 a second run with no change adds no person and no history entry", async () => {
    const before = await internalPeopleInStore(system);
    const historyBefore = (await Promise.all(before.map((person) => auditedHistoryOf(system, "person", person.id)))).map((history) => history.length);
    const result = await system.runInternalPeopleSync();
    expect(result).toMatchObject({ kind: "succeeded", failed: 0 });
    const after = await internalPeopleInStore(system);
    expect(after.map((person) => person.id).sort()).toEqual(before.map((person) => person.id).sort());
    const historyAfter = await Promise.all(before.map((person) => auditedHistoryOf(system, "person", person.id)));
    expect(historyAfter.map((history) => history.length)).toEqual(historyBefore);
    // The limit only stops a hung run, and is no speed target: the case reads every person's history twice, which
    // passes Vitest's 5 s default when the whole suite is running.
  }, 60_000);

  it("fr_023 after the key's title change and a second run the new title shows", async () => {
    const changed = keyInternalPeople().find((entry) => entry.internalPerson.afterDirectoryChange !== undefined)!;
    const { hubUser, afterDirectoryChange } = changed.internalPerson;
    system.changeDirectoryJobTitle(hubUser, afterDirectoryChange!.positionTitle);
    await system.runInternalPeopleSync();
    const stored = (await internalPeopleInStore(system)).filter((person) => person.hubUser === hubUser);
    expect(stored).toHaveLength(1);
    expect(stored[0].row.jobtitle).toBe(afterDirectoryChange!.positionTitle);
    const history = await auditedHistoryOf(system, "person", stored[0].id);
    expect(history.length, "the title change is in the history").toBeGreaterThan(1);
  });

  it("fs_reg_05 every seeded user who may view business records finds each internal person; the others do not", async () => {
    const people = await internalPeopleInStore(system);
    const stored = new Map(people.map((person) => [person.hubUser, person.id]));
    const rowOf = new Map(people.map((person) => [person.hubUser, person.row]));
    // The two seeded people are in team scopes, not hub-wide (T014 assumption), so only the people the sync made are asked.
    const asked = keyInternalPeople().filter((entry) => entry.internalPerson.afterDirectoryChange === undefined && !wasSeeded(stored.get(entry.internalPerson.hubUser) ?? ""));
    expect(asked.length).toBeGreaterThan(0);
    const tokens = new Map<string, string>();
    const differences: string[] = [];
    for (const entry of asked) {
      const token = tokens.get(entry.seededUser) ?? await system.tokenFor(entry.seededUser);
      tokens.set(entry.seededUser, token);
      const reply = await callBackend(system, token, "GET", `/api/v1/register/people/${stored.get(entry.internalPerson.hubUser)}`);
      if ((reply.status === 200) !== entry.internalPerson.foundBySeededUser) {
        differences.push(`${entry.seededUser}: the key says found=${entry.internalPerson.foundBySeededUser}, the door answered ${reply.status} (stored scope ${rowOf.get(entry.internalPerson.hubUser)?.srih_scope}, sensitivity ${rowOf.get(entry.internalPerson.hubUser)?.srih_sensitivity}, source ${rowOf.get(entry.internalPerson.hubUser)?.srih_source})`);
      }
    }
    expect([...new Set(differences)]).toEqual([]);
  });
});
