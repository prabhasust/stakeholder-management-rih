// F-014 T032 (TS-28; FR-024, FR-025, FS-REG-10, FS-MIG-03, BRU-06 for the flag; the AI part is F-028's): `confirmStakeholder` on the started system.
// - The unverified flag shows in the list, in search and on the page.
// - A Data Steward who may edit the record confirms it: the flag clears, and CON-08's history, read as the audit call
//   context, holds who and when, and `verified` earlier false and new true.
// - Every other role is refused 403 `not_allowed` and the record stays unverified; a record the user may not open is the
//   same 404 as a missing id; an already confirmed record is refused too.
// - Records created through the register doors are not flagged.
// - A missing If-Match is 400, a stale one is 412, a repeat with the same Idempotency-Key gives the first reply.
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { allCards, problemWithoutRequestId, registerContractErrors, registerDoors, seedTable, userMayOpen, type SeedRow } from "../support/register-doors";
import { auditedHistoryOf, pageOf } from "../support/register-owners";
import { creationScopeOf, factsOfSeed, mayDo, newPersonBody, oneUserPerRoleSet, organisationUserMayOpen, registerWrites, storeWrites } from "../support/register-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
afterEach(() => { system.records.reset(); });

const everyUser = () => seededUsers().map((user) => user.hubUserId);
const active = (row: SeedRow) => row.row.statecode !== 1;
const unverified = (row: SeedRow) => row.row.srih_verified === false && active(row);
const unverifiedStakeholders = () => [...seedTable("contacts"), ...seedTable("accounts")].filter(unverified);
const kindOf = (row: SeedRow) => (row.entitySet === "contacts" ? "people" : "organisations");

/** Users who may confirm this record: F-006's approve (unverified-stakeholder grant) and edit, and may open it. */
const confirmers = (row: SeedRow) => everyUser().filter((user) => userMayOpen(user, row) && mayDo(user, "approve", factsOfSeed(row)) && mayDo(user, "edit", factsOfSeed(row)));

/** An unverified record that some user may confirm, and that user. */
function anUnverifiedToConfirm(): { row: SeedRow; user: string } {
  for (const row of unverifiedStakeholders()) {
    const user = confirmers(row)[0];
    if (user !== undefined) return { row, user };
  }
  throw new Error("No unverified stakeholder that a seeded user may confirm.");
}
const versionOf = async (token: string, row: SeedRow) => String((await pageOf(system, token, row)).body.version);

describe("TS-28 the unverified flag shows (FR-024)", () => {
  it("fr_024 list, search and page all say unverified for a record the user may open", async () => {
    const { row, user } = anUnverifiedToConfirm();
    const token = await system.tokenFor(user);
    const card = (await allCards(system, token)).find((candidate) => candidate.id === row.id);
    expect(card?.unverified, "list").toBe(true);
    const searched = await registerDoors.searchStakeholders(system, token, { keyword: String(row.row.fullname ?? row.row.name) });
    expect((searched.body.cards as Array<{ id: string; unverified: boolean }>).find((candidate) => candidate.id === row.id)?.unverified, "search").toBe(true);
    expect((await pageOf(system, token, row)).body.unverified, "page").toBe(true);
  });
});

describe("TS-28 a Data Steward who may edit it confirms (FR-025)", () => {
  it("fr_025 the flag clears and the history holds who, when, and verified false then true", async () => {
    const { row, user } = anUnverifiedToConfirm();
    const token = await system.tokenFor(user);
    const before = await pageOf(system, token, row);
    expect(before.body.registerActions.mayConfirm, "the page offers Confirm").toBe(true);
    const history = (await auditedHistoryOf(system, row.entitySet === "contacts" ? "person" : "organisation", row.id)).length;

    const reply = await registerWrites.confirmStakeholder(system, token, kindOf(row), row.id, { version: before.body.version });
    expect(reply.status, reply.text).toBe(200);
    expect(registerContractErrors("WriteResult", reply.body)).toEqual([]);

    const after = await pageOf(system, token, row);
    expect(after.body.unverified).toBe(false);
    expect(after.body.registerActions.mayConfirm, "nothing left to confirm").toBe(false);
    const entries = await auditedHistoryOf(system, row.entitySet === "contacts" ? "person" : "organisation", row.id);
    expect(entries.length).toBeGreaterThan(history);
    const confirmed = entries.find((entry) => entry.changes.some((change) => change.field === "verified"))!;
    expect(confirmed, "an entry that changed verified").toBeDefined();
    expect(confirmed.by, "who").toBe(user);
    expect(Number.isNaN(Date.parse(confirmed.at)), "when").toBe(false);
    expect(confirmed.changes.find((change) => change.field === "verified")).toEqual({ field: "verified", earlier: false, new: true });
  });

  it("fr_025 an already confirmed record is refused 403 not_allowed", async () => {
    const { row, user } = anUnverifiedToConfirm();
    const token = await system.tokenFor(user);
    const first = await registerWrites.confirmStakeholder(system, token, kindOf(row), row.id, { version: await versionOf(token, row) });
    expect(first.status, first.text).toBe(200);
    const again = await registerWrites.confirmStakeholder(system, token, kindOf(row), row.id, { version: String(first.body.version) });
    expect(again.status, again.text).toBe(403);
    expect(again.body.type).toBe("urn:srih:problem:not_allowed");
  });
});

describe("TS-28 every other role is refused, and a hidden record is a missing one (FR-025)", () => {
  it("fr_025 each role set that may open the record and not confirm it → 403 not_allowed, still unverified", async () => {
    const { row } = anUnverifiedToConfirm();
    const refusedUsers = oneUserPerRoleSet().filter((user) => userMayOpen(user, row) && !confirmers(row).includes(user));
    expect(refusedUsers.length, "role sets that may open it and not confirm it").toBeGreaterThan(0);
    for (const user of refusedUsers) {
      const token = await system.tokenFor(user);
      const reply = await registerWrites.confirmStakeholder(system, token, kindOf(row), row.id, { version: await versionOf(token, row) });
      expect(reply.status, `${user}: ${reply.text}`).toBe(403);
      expect(reply.body.type).toBe("urn:srih:problem:not_allowed");
      expect((await pageOf(system, token, row)).body.unverified, `${user} still sees it unverified`).toBe(true);
    }
  });

  it("fs_acc_04 a Data Steward who may not open the record gets the same 404 as a missing id", async () => {
    // A Data Steward (whose role holds the grant) and an unverified record in a scope or level the steward cannot open.
    const stewards = seededUsers().filter((user) => user.roles.includes("data_steward")).map((user) => user.hubUserId);
    const pair = unverifiedStakeholders().flatMap((candidate) => stewards.filter((steward) => !userMayOpen(steward, candidate)).map((steward) => ({ row: candidate, steward })))[0];
    expect(pair, "a Data Steward who may not open an unverified record").toBeDefined();
    const { row, steward } = pair;
    const token = await system.tokenFor(steward);
    const hidden = await registerWrites.confirmStakeholder(system, token, kindOf(row), row.id, { version: "1" });
    const missing = await registerWrites.confirmStakeholder(system, token, kindOf(row), randomUUID(), { version: "1" });
    expect(hidden.status).toBe(404);
    expect(problemWithoutRequestId(hidden)).toEqual(problemWithoutRequestId(missing));
  });
});

describe("TS-28 records made through the register are not flagged (FR-024)", () => {
  it("fr_024 a person created through createPerson is not unverified", async () => {
    const user = everyUser().find((candidate) => {
      const { scope, sensitivity } = creationScopeOf(candidate);
      return organisationUserMayOpen(candidate, scope) !== undefined && mayDo(candidate, "create", { table: "contact", kindClass: "business", scope: scope as never, sensitivity: sensitivity as never, responsiblePerson: candidate, hasParent: false, isLink: false, personType: "external" });
    })!;
    const { scope, sensitivity } = creationScopeOf(user);
    const token = await system.tokenFor(user);
    const created = await registerWrites.createPerson(system, token, newPersonBody(organisationUserMayOpen(user, scope)!.id, scope, sensitivity));
    expect(created.status, created.text).toBe(201);
    expect(created.body.unverified).toBe(false);
    expect((await allCards(system, token)).find((card) => card.id === created.body.id)?.unverified).toBe(false);
  });
});

describe("TS-28 the request's headers (FR-010)", () => {
  it("fr_010 no If-Match → 400 naming If-Match; no Idempotency-Key → 400; a stale version → 412", async () => {
    const { row, user } = anUnverifiedToConfirm();
    const token = await system.tokenFor(user);
    const noVersion = await registerWrites.confirmStakeholder(system, token, kindOf(row), row.id);
    expect([noVersion.status, noVersion.body.field]).toEqual([400, "If-Match"]);
    const noKey = await registerWrites.confirmStakeholder(system, token, kindOf(row), row.id, { version: await versionOf(token, row), key: null });
    expect([noKey.status, noKey.body.field]).toEqual([400, "Idempotency-Key"]);
    const stale = await registerWrites.confirmStakeholder(system, token, kindOf(row), row.id, { version: "not-the-version" });
    expect(stale.status).toBe(412);
    expect((await pageOf(system, token, row)).body.unverified).toBe(true);
  });

  it("fr_010 a repeat with the same Idempotency-Key gives the first reply and one write", async () => {
    const { row, user } = anUnverifiedToConfirm();
    const token = await system.tokenFor(user);
    const version = await versionOf(token, row);
    const key = randomUUID();
    const first = await registerWrites.confirmStakeholder(system, token, kindOf(row), row.id, { version, key, requestId: randomUUID() });
    const repeatId = randomUUID();
    const second = await registerWrites.confirmStakeholder(system, token, kindOf(row), row.id, { version, key, requestId: repeatId });
    expect([first.status, second.status]).toEqual([200, 200]);
    expect(second.body).toEqual(first.body);
    expect(storeWrites(system, [repeatId]), "the repeat wrote nothing").toHaveLength(0);
  });
});
