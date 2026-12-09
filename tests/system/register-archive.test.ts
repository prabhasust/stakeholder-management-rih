// F-014 T028 (TS-27, TS-14 archive part; FR-022, FR-011; FS-REG-01, BRU-10): `archiveStakeholder` on the started system.
// - A Data Steward or S&E Lead who may archive the record archives it: it leaves the default list and search, shows
//   with `includeArchived` marked archived, and keeps its links, owners and history.
// - Every other role is refused 403 `not_allowed` and the record is unchanged.
// - An internal person is refused 403 `not_allowed` (TS-14), as an archived record archived again is.
// - Archiving an organisation does not archive its units or people.
// - No route deletes a person or an organisation.
// - A hidden record is the same 404 as a missing id; no If-Match is 400; a stale one is 412; a repeat with the same
//   Idempotency-Key gives the first reply and one archive.
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { allCards, problemWithoutRequestId, registerContractErrors, registerDoors, seedTable, userMayOpen, type SeedRow } from "../support/register-doors";
import { auditedHistoryOf, pageOf, pathOf, tableOf } from "../support/register-owners";
import { factsOfSeed, mayDo, oneUserPerRoleSet, registerWrites, storeWrites } from "../support/register-writes";

// F-016: the pack holds many more links, so every list read is slower; the default five seconds is too tight.
vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
// Each test archives something; each starts from the seed again (the tokens made before stay good).
afterEach(() => { system.records.reset(); });

const everyUser = () => seededUsers().map((user) => user.hubUserId);
const isInternal = (row: SeedRow) => row.row.srih_persontype === "internal";
const active = (row: SeedRow) => row.row.statecode !== 1;

/** A user who may archive this record, and the same record's other openers who may not. */
const archivers = (row: SeedRow) => everyUser().filter((user) => userMayOpen(user, row) && mayDo(user, "delete", factsOfSeed(row)));

/** An external person with an owner and a link, that some user may archive, and that user. */
function aPersonToArchive(): { row: SeedRow; user: string } {
  for (const row of seedTable("contacts").filter((candidate) => active(candidate) && !isInternal(candidate))) {
    const user = archivers(row)[0];
    if (user !== undefined) return { row, user };
  }
  throw new Error("No external person that a seeded user may archive.");
}

const versionOf = async (token: string, row: SeedRow) => String((await pageOf(system, token, row)).body.version);

describe("TS-27 archive by a Data Steward or S&E Lead (FR-022)", () => {
  it("fr_022 archived: gone from the default list and search, present with includeArchived, links, owners and history kept", async () => {
    const { row, user } = aPersonToArchive();
    const token = await system.tokenFor(user);
    const before = await pageOf(system, token, row);
    expect(before.status).toBe(200);
    const history = (await auditedHistoryOf(system, "person", row.id)).length;

    const reply = await registerWrites.archiveStakeholder(system, token, "people", row.id, { version: before.body.version });
    expect(reply.status, reply.text).toBe(200);
    expect(registerContractErrors("WriteResult", reply.body)).toEqual([]);
    expect(reply.body.id).toBe(row.id);

    expect((await allCards(system, token)).map((card) => card.id), "default list").not.toContain(row.id);
    const searched = await registerDoors.searchStakeholders(system, token, { keyword: String(row.row.fullname) });
    expect((searched.body.cards as Array<{ id: string }>).map((card) => card.id), "default search").not.toContain(row.id);
    const withArchived = await allCards(system, token, { includeArchived: true });
    expect(withArchived.find((card) => card.id === row.id)?.archived, "listed as archived with includeArchived").toBe(true);

    const after = await pageOf(system, token, row);
    expect(after.status).toBe(200);
    expect(after.body.archived).toBe(true);
    expect(after.body.owners, "owners kept").toEqual(before.body.owners);
    expect(after.body.linked, "links kept").toEqual(before.body.linked);
    const afterHistory = await auditedHistoryOf(system, "person", row.id);
    expect(afterHistory.length, "history kept and added to").toBeGreaterThan(history);
    expect(afterHistory.some((entry) => entry.action === "archive")).toBe(true);
  });

  it("fr_022 an organisation's units and people are not archived with it", async () => {
    const organisation = seedTable("accounts").find((row) => active(row) && seedTable("accounts").some((unit) => unit.row._parentaccountid_value === row.id && active(unit)) && archivers(row).length > 0)!;
    expect(organisation, "an organisation with units that some user may archive").toBeDefined();
    const user = archivers(organisation)[0];
    const token = await system.tokenFor(user);
    const reply = await registerWrites.archiveStakeholder(system, token, "organisations", organisation.id, { version: await versionOf(token, organisation) });
    expect(reply.status, reply.text).toBe(200);
    for (const unit of seedTable("accounts").filter((row) => row.row._parentaccountid_value === organisation.id && active(row))) {
      expect(system.records.readRow("accounts", unit.id)?.statecode, `unit ${unit.id}`).not.toBe(1);
    }
    for (const person of seedTable("contacts").filter((row) => row.row._parentcustomerid_value === organisation.id && active(row))) {
      expect(system.records.readRow("contacts", person.id)?.statecode, `person ${person.id}`).not.toBe(1);
    }
  });
});

describe("TS-27 every other role is refused (FR-022)", () => {
  it("fr_022 each role set that may not archive → 403 not_allowed, and the record is still listed", async () => {
    const { row } = aPersonToArchive();
    const refusedUsers = oneUserPerRoleSet().filter((user) => userMayOpen(user, row) && !mayDo(user, "delete", factsOfSeed(row)));
    expect(refusedUsers.length, "role sets that may open the record and not archive it").toBeGreaterThan(0);
    for (const user of refusedUsers) {
      const token = await system.tokenFor(user);
      const reply = await registerWrites.archiveStakeholder(system, token, "people", row.id, { version: await versionOf(token, row) });
      expect(reply.status, `${user}: ${reply.text}`).toBe(403);
      expect(reply.body.type).toBe("urn:srih:problem:not_allowed");
      expect((await allCards(system, token)).map((card) => card.id), `${user} still lists it`).toContain(row.id);
    }
  });

  it("fs_reg_01 an internal person → 403 not_allowed (TS-14), for a user who may archive other people", async () => {
    const internal = seedTable("contacts").find((row) => active(row) && isInternal(row))!;
    const user = everyUser().find((candidate) => userMayOpen(candidate, internal) && archivers(aPersonToArchive().row).includes(candidate))!;
    expect(user, "a user who may open the internal person and archive an external one").toBeDefined();
    const token = await system.tokenFor(user);
    const reply = await registerWrites.archiveStakeholder(system, token, "people", internal.id, { version: await versionOf(token, internal) });
    expect(reply.status, reply.text).toBe(403);
    expect(reply.body.type).toBe("urn:srih:problem:not_allowed");
    expect(system.records.readRow("contacts", internal.id)?.statecode).not.toBe(1);
  });

  it("fr_022 archiving an archived record again is refused 403 not_allowed", async () => {
    const { row, user } = aPersonToArchive();
    const token = await system.tokenFor(user);
    const first = await registerWrites.archiveStakeholder(system, token, "people", row.id, { version: await versionOf(token, row) });
    expect(first.status, first.text).toBe(200);
    const again = await registerWrites.archiveStakeholder(system, token, "people", row.id, { version: String(first.body.version) });
    expect(again.status, again.text).toBe(403);
    expect(again.body.type).toBe("urn:srih:problem:not_allowed");
  });

  it("fs_acc_04 a hidden record is the same 404 as a missing id", async () => {
    // An archiver who cannot open some person: not every archiver sees every record.
    const people = seedTable("contacts").filter((candidate) => active(candidate) && !isInternal(candidate));
    const row = people.find((candidate) => archivers(candidate).some((user) => people.some((other) => !userMayOpen(user, other))))!;
    expect(row, "a person that an archiver who cannot open every person may archive").toBeDefined();
    const user = archivers(row).find((candidate) => people.some((other) => !userMayOpen(candidate, other)))!;
    const hidden = people.find((candidate) => !userMayOpen(user, candidate))!;
    const token = await system.tokenFor(user);
    const refused = await registerWrites.archiveStakeholder(system, token, "people", hidden.id, { version: await versionOf(token, row) });
    const missing = await registerWrites.archiveStakeholder(system, token, "people", randomUUID(), { version: await versionOf(token, row) });
    expect(refused.status).toBe(404);
    expect(problemWithoutRequestId(refused)).toEqual(problemWithoutRequestId(missing));
  });
});

describe("TS-27 the request's headers and no delete (FR-022, FR-010)", () => {
  it("fr_010 no If-Match → 400 naming If-Match; no Idempotency-Key → 400 naming Idempotency-Key; a stale version → 412", async () => {
    const { row, user } = aPersonToArchive();
    const token = await system.tokenFor(user);
    const noVersion = await registerWrites.archiveStakeholder(system, token, "people", row.id);
    expect(noVersion.status).toBe(400);
    expect(noVersion.body.field).toBe("If-Match");
    const noKey = await registerWrites.archiveStakeholder(system, token, "people", row.id, { version: await versionOf(token, row), key: null });
    expect(noKey.status).toBe(400);
    expect(noKey.body.field).toBe("Idempotency-Key");
    const stale = await registerWrites.archiveStakeholder(system, token, "people", row.id, { version: "not-the-version" });
    expect(stale.status).toBe(412);
    expect((await allCards(system, token)).map((card) => card.id)).toContain(row.id);
  });

  it("fr_010 a repeat with the same Idempotency-Key gives the first reply and one archive", async () => {
    const { row, user } = aPersonToArchive();
    const token = await system.tokenFor(user);
    const version = await versionOf(token, row);
    const key = randomUUID();
    const first = await registerWrites.archiveStakeholder(system, token, "people", row.id, { version, key, requestId: randomUUID() });
    const repeatId = randomUUID();
    const second = await registerWrites.archiveStakeholder(system, token, "people", row.id, { version, key, requestId: repeatId });
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(second.body).toEqual(first.body);
    expect(storeWrites(system, [repeatId]), "the repeat wrote nothing").toHaveLength(0);
  });

  it("fs_reg_01 no route deletes a person or an organisation", async () => {
    const { row, user } = aPersonToArchive();
    const token = await system.tokenFor(user);
    for (const method of ["DELETE", "PUT"]) {
      const reply = await callBackend(system, token, method, `/api/v1/register/${pathOf(row)}/${row.id}`, { headers: { "idempotency-key": randomUUID(), "if-match": await versionOf(token, row) } });
      expect([404, 405], `${method}: ${reply.status}`).toContain(reply.status);
    }
    const organisation = seedTable("accounts").find(active)!;
    const reply = await callBackend(system, token, "DELETE", `/api/v1/register/${pathOf(organisation)}/${organisation.id}`, { headers: { "idempotency-key": randomUUID() } });
    expect([404, 405]).toContain(reply.status);
    expect(tableOf(row)).toBe("person");
    expect((await allCards(system, token)).map((card) => card.id)).toContain(row.id);
  });
});
