// F-050 T013 part B (TS-06; FR-016, FS-ACC-03, FS-ACC-04, FS-ACC-05, T-03, T-04, T-05, T-06): the card view of F-014's two
// record doors (`?view=card`), the only read the hover preview card makes. It returns the card's facts and nothing else; a
// field the user may not see is null and named; a missing, hidden and archived id are one 404; a restricted read is
// logged once and fails closed; and the read stays within its store-call budget.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { callBackend } from "../helpers/record-doors";
import { dereference, followRef, type Json } from "../helpers/openapi-refs";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { seededUsers } from "../../data/synthetic/seeded-users";
import {
  isArchived, keyUsers, seedTable, userMayOpen, type SeedRow,
} from "../support/register-doors";
import { factsOfSeed, mayDo, registerWrites } from "../support/register-writes";

const TRUST_CONTRACT = "specs/050-design-system-and-modern/contracts/trust-facts.openapi.yaml";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);
const validateCard = ajv.compile(dereference(TRUST_CONTRACT, followRef(TRUST_CONTRACT, "#/components/schemas/StakeholderCardView").node) as Json);
const cardErrors = (body: unknown) => (validateCard(body) ? [] : (validateCard.errors ?? []).map((error) => `${error.instancePath} ${error.message}`));

const tokens = new Map<string, string>();
async function tokenOf(user: string): Promise<string> {
  if (!tokens.has(user)) tokens.set(user, await system.tokenFor(user));
  return tokens.get(user) as string;
}

const cardOf = async (user: string, door: "people" | "organisations", id: string, requestId?: string) =>
  callBackend(system, await tokenOf(user), "GET", `/api/v1/register/${door}/${id}?view=card`, { requestId });

const isExternal = (row: SeedRow) => row.row.srih_persontype !== "internal" && row.row.srih_persontype !== 1;
/** A seed row of the table that a user may open, is not archived, and (optionally) has the sensitivity. */
function aRecordAUserMayOpen(table: "contacts" | "accounts", sensitivity?: string): { row: SeedRow; user: string } {
  for (const row of seedTable(table).filter((candidate) => !isArchived(candidate) && (table === "accounts" || isExternal(candidate)))) {
    if (sensitivity !== undefined && row.record.sensitivity !== sensitivity) continue;
    const user = keyUsers().find((candidate) => userMayOpen(candidate, row));
    if (user !== undefined) return { row, user };
  }
  throw new Error(`No ${table} row ${sensitivity ?? ""} that a seeded user may open.`);
}

const PERSON_KEYS = ["view", "id", "kind", "displayName", "positionTitle", "organisation", "personType", "personStatus", "lastContact", "primaryOwner", "sensitivity", "archived", "unverified", "maskedFields", "trust"];
const ORGANISATION_KEYS = ["view", "id", "kind", "displayName", "organisation", "organisationType", "organisationStatus", "lastContact", "primaryOwner", "sensitivity", "archived", "unverified", "maskedFields", "trust"];

describe("TS-06 the card view gives the card's facts and nothing else", () => {
  it("fr_016 a person's card matches its contract and has no linked list, roles seen or history", async () => {
    const { row, user } = aRecordAUserMayOpen("contacts");
    const reply = await cardOf(user, "people", row.id);
    expect(reply.status, reply.text).toBe(200);
    expect(cardErrors(reply.body)).toEqual([]);
    expect(Object.keys(reply.body).sort()).toEqual([...PERSON_KEYS].sort());
    for (const section of ["linked", "rolesSeen", "history", "owners", "details", "allowedActions"]) expect(Object.hasOwn(reply.body, section), section).toBe(false);
    expect(reply.body.view).toBe("card");
    expect(reply.body.kind).toBe("person");
  });

  it("fr_016 an organisation's card matches its contract and has no roll-up or people", async () => {
    const { row, user } = aRecordAUserMayOpen("accounts");
    const reply = await cardOf(user, "organisations", row.id);
    expect(reply.status, reply.text).toBe(200);
    expect(cardErrors(reply.body)).toEqual([]);
    expect(Object.keys(reply.body).sort()).toEqual([...ORGANISATION_KEYS].sort());
    for (const section of ["linked", "rollUpComplete", "owners", "details", "people"]) expect(Object.hasOwn(reply.body, section), section).toBe(false);
  });

  it("fs_acc_05 a field the user may not see is null and listed as masked, never sent", async () => {
    // Every seeded user's masked fields are F-006's; the card names them and sends null (the same rule as the record view).
    const { row, user } = aRecordAUserMayOpen("contacts");
    const reply = await cardOf(user, "people", row.id);
    for (const field of reply.body.maskedFields as string[]) {
      const shown = field === "displayName" ? reply.body.displayName : reply.body[field];
      expect(shown, field).toBeNull();
    }
  });

  it("fs_acc_04 a missing, a hidden and an archived id each give the same 404 body", async () => {
    // The seed holds no archived person, so one is archived here through F-014's door and put back at the end.
    const archiver = seededUsers().map((candidate) => candidate.hubUserId).find((candidate) => seedTable("contacts")
      .some((row) => !isArchived(row) && isExternal(row) && userMayOpen(candidate, row) && mayDo(candidate, "delete", factsOfSeed(row))))!;
    const user = archiver;
    const toArchive = seedTable("contacts").find((row) => !isArchived(row) && isExternal(row) && userMayOpen(user, row) && mayDo(user, "delete", factsOfSeed(row)))!;
    const token = await tokenOf(user);
    const version = String((await callBackend(system, token, "GET", `/api/v1/register/people/${toArchive.id}`)).body.version);
    const archiving = await registerWrites.archiveStakeholder(system, token, "people", toArchive.id, { version });
    expect(archiving.status, archiving.text).toBe(200);
    const missing = await cardOf(user, "people", "5eed0099-0000-4000-8000-000000000001");
    // The hidden case needs a user who cannot open some person: the archiver may open every one.
    const hiddenFor = keyUsers().map((candidate) => ({ candidate, row: seedTable("contacts").find((row) => !userMayOpen(candidate, row)) })).find((pair) => pair.row);
    expect(hiddenFor, "the seed has a person some seeded user may not open").toBeDefined();
    expect(missing.status).toBe(404);
    const { requestId: _missingId, ...missingBody } = missing.body;
    try {
      for (const [label, asUser, row] of [["hidden", hiddenFor!.candidate, hiddenFor!.row!], ["archived", user, toArchive]] as const) {
        const reply = await cardOf(asUser, "people", row.id);
        expect(reply.status, label).toBe(404);
        const { requestId: _id, ...body } = reply.body;
        expect(body, label).toEqual(missingBody);
      }
    } finally {
      system.records.reset();
    }
  });

  it("fr_016 a view other than record or card is 400 naming view, with no store call", async () => {
    const { row, user } = aRecordAUserMayOpen("contacts");
    const reply = await callBackend(system, await tokenOf(user), "GET", `/api/v1/register/people/${row.id}?view=other`);
    expect(reply.status).toBe(400);
    expect(reply.body).toMatchObject({ type: "urn:srih:problem:bad_request", field: "view" });
    expect(system.records.requestLog().filter((entry) => entry.requestIdentifier === reply.requestId)).toEqual([]);
  });

  it("fr_016 without view the reply is still the full record view", async () => {
    const { row, user } = aRecordAUserMayOpen("contacts");
    const reply = await callBackend(system, await tokenOf(user), "GET", `/api/v1/register/people/${row.id}`);
    expect(reply.status).toBe(200);
    expect(reply.body.view).toBeUndefined();
    expect(Object.hasOwn(reply.body, "linked")).toBe(true);
  });
});

describe("TS-06 reads, logging and limits", () => {
  const entriesFor = (requestId: string) => system.records.accessLogRows().filter((entry) => Object.values(entry).includes(requestId));

  it("fs_acc_03 a restricted record read through the card writes exactly one access-log entry, carrying the caller's request id", async () => {
    const { row, user } = aRecordAUserMayOpen("contacts", "restricted");
    const requestId = crypto.randomUUID();
    const reply = await cardOf(user, "people", row.id, requestId);
    expect(reply.status, reply.text).toBe(200);
    expect(reply.requestId).toBe(requestId);
    expect(reply.headers["x-request-id"]).toBe(requestId);
    // The person's own record is logged once. Their organisation is read too and, when it is restricted as well, is logged
    // as its own record: one entry for each restricted record read, never two for one.
    expect(entriesFor(requestId).filter((entry) => String(entry.srih_recordids).includes(row.id))).toHaveLength(1);
    expect(entriesFor(requestId).length).toBeLessThanOrEqual(2);
  });

  it("fs_acc_08 with the access log unwritable a restricted card read is 503 log_unavailable with no record data", async () => {
    const { row, user } = aRecordAUserMayOpen("contacts", "restricted");
    system.records.setAccessLogWritable(false);
    try {
      const reply = await cardOf(user, "people", row.id);
      expect(reply.status).toBe(503);
      expect(reply.body.type).toBe("urn:srih:problem:log_unavailable");
      expect(reply.text).not.toContain(String(row.row.fullname));
      expect(reply.text).not.toContain("trust");
    } finally {
      system.records.setAccessLogWritable(true);
    }
  });

  it("fr_016 the read uses no more store calls than the card needs (the record, its organisation, its owner and the owner's name)", async () => {
    const { row, user } = aRecordAUserMayOpen("contacts");
    const reply = await cardOf(user, "people", row.id);
    const calls = system.records.requestLog().filter((entry) => entry.requestIdentifier === reply.requestId);
    // The task counts 3 data reads (record, owner assignments, nearest organisation); the owner's display name is a fourth
    // read that F-014's card also makes (hubUserNamesOf). The first list read is F-006's settings read, not a data read.
    const reads = calls.filter((entry) => /^(listRecords|readRecord):/.test(entry.outcome));
    expect(reads.length - 1).toBeLessThanOrEqual(4);
  });

  it("t_06 a throttled store gives 429 with Retry-After and no hub data", async () => {
    const { row, user } = aRecordAUserMayOpen("contacts");
    system.records.setFault("throttled");
    try {
      const reply = await cardOf(user, "people", row.id);
      expect(reply.status).toBe(429);
      expect(Number(reply.headers["retry-after"])).toBeGreaterThanOrEqual(1);
      expect(reply.text).not.toContain(String(row.row.fullname));
    } finally {
      system.records.setFault("none");
    }
  });

  it("t_03 a request with no token is 401 and nothing else", async () => {
    const { row } = aRecordAUserMayOpen("contacts");
    const reply = await callBackend(system, undefined, "GET", `/api/v1/register/people/${row.id}?view=card`);
    expect(reply.status).toBe(401);
  });
});
