// T035 (F-039 FR-002, FR-013, FR-014, FR-017, FR-018, FR-032, NFR-RF-01, NFR-INT-07): the four /api/v1/dynamics routes through
// the started system, as seeded users. T-IT69 is today's fail-closed result (OI-01: SYS-015 has no data class and no
// Australian location). T-IT69-VIEW is what flows once a person records them, under the test-only catalogue view
// (DEC-F039-03). T-RID-01 follows one request id from the caller to the mock. T-CTR-03 checks every reply against the
// BFF contract with undeclared properties refused. Synthetic data only.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import { seededUsersWithGroups } from "../support/seeded-access-settings";
import { F039_CONTRACT } from "../support/f039-doors";
import { sendRequest } from "../helpers/identity-mock-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const bffContract = loadOpenApiContract(F039_CONTRACT);
const VIEW = { dataClasses: ["public", "general", "general-personal"], residency: "Australia" };
const REQUEST_ID = "9d2f6b0e-4c1a-4f6e-8a57-3b1c0d9e7a42";

interface SeedRecord { itemId: string; kind: string; sensitivity: string; mockSeedForm: { faultFixtureId?: string }; realInterfaceForm: Record<string, string | null> }
interface KeyEntry {
  itemId: string;
  asCatalogued: Record<string, string>;
  withTestOnlyCatalogueView: { visibleTo?: string[]; notVisibleTo?: string[]; titleOutOfDate?: boolean; hubCurrentTitle?: string };
}

const records = (JSON.parse(readFileSync("data/synthetic/seeds/sys-015.json", "utf8")) as { records: SeedRecord[] }).records
  .filter((record) => record.mockSeedForm.faultFixtureId === undefined);
const answerKey = new Map((JSON.parse(readFileSync("data/synthetic/answer-key/f039-answer-key.json", "utf8")) as KeyEntry[]).map((entry) => [entry.itemId, entry]));
const keyOf = (record: SeedRecord) => answerKey.get(record.itemId)!;
const accounts = records.filter((record) => record.kind === "dynamics-account");
const contacts = records.filter((record) => record.kind === "dynamics-contact");
const idOf = (record: SeedRecord) => String(record.realInterfaceForm.accountid ?? record.realInterfaceForm.contactid);
const visibleTo = (list: SeedRecord[], user: string) => list.filter((record) => keyOf(record).withTestOnlyCatalogueView.visibleTo?.includes(user)).map(idOf).sort();
// The users who can sign in to the hub at all: a role and a group. The route's own rules are the same for each of them.
const users = seededUsersWithGroups().filter((user) => user.roles.length > 0 && user.groupIds.length > 0).map((user) => user.hubUserId);

let system: StartedSystem;
const call = (token: string | undefined, path: string, headers: Record<string, string> = {}) =>
  sendRequest(system.certificate, `${system.addresses.backend}${path}`, { headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers } });
const problems = (schema: string, body: unknown) => bffContract.validateDetailed(schema, body);

/** Every record a user is shown, page after page. */
async function readEveryPage(token: string, path: string, pageSize = 50): Promise<Array<Record<string, unknown>>> {
  const found: Array<Record<string, unknown>> = [];
  let pageToken: string | undefined;
  for (let pages = 0; pages < 100; pages += 1) {
    const reply = await call(token, `${path}?pageSize=${pageSize}${pageToken ? `&pageToken=${pageToken}` : ""}`);
    if (reply.status !== 200) throw new Error(`A page gave ${reply.status}: ${reply.text}`);
    const body = reply.json() as { items: Array<Record<string, unknown>>; nextPageToken: string | null };
    found.push(...body.items);
    if (body.nextPageToken === null) return found;
    pageToken = body.nextPageToken;
  }
  throw new Error("Too many pages");
}

describe("T-IT69 [FR-002, FR-013] as catalogued: Dynamics 365 is off and nothing is read", () => {
  beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 240_000);
  afterAll(async () => { await system?.stop(); });

  it("gives 503 unavailable to two users, makes 0 calls to the mock, and health is { unknown, disabled }", async () => {
    const [first, second] = users;
    for (const user of [first, second]) {
      const reply = await call(await system.tokenFor(user), "/api/v1/dynamics/contacts");
      expect(reply.status).toBe(503);
      expect(problems("Problem", reply.json())).toEqual([]);
      expect(reply.json()).toMatchObject({ type: "urn:srih:problem:unavailable" });
    }
    expect(system.dynamics.mock.receivedCalls(system.dynamics.runId)).toHaveLength(0);
    expect(await system.dynamics.health()).toEqual({ state: "unknown", mode: "disabled" });
    const expected = answerKey.get("PACK-ITEM-390001")!.asCatalogued["T-IT69"];
    expect(expected).toBe("forbidden:location_not_approved");
  }, 120_000);

  it("gives the same 503 for the other three routes and for a bad token, 401, with no call", async () => {
    const token = await system.tokenFor(users[0]);
    const id = "5eed0391-0000-4000-8000-000000000001";
    for (const path of ["/api/v1/dynamics/accounts", `/api/v1/dynamics/accounts/${id}`, `/api/v1/dynamics/contacts/${id}`]) {
      expect((await call(token, path)).status, path).toBe(503);
    }
    expect((await call("not-a-token", "/api/v1/dynamics/accounts")).status).toBe(401);
    expect(system.dynamics.mock.receivedCalls(system.dynamics.runId)).toHaveLength(0);
  }, 120_000);
});

describe("T-IT69-VIEW [FR-001, FR-002, FR-018] data flowing, under the test-only catalogue view", () => {
  const diagnostics: Array<{ requestIdentifier?: string }> = [];
  beforeAll(async () => {
    system = await startSystem({
      write: () => undefined,
      dynamics: { testOnlyCatalogueEntry: VIEW, onDiagnostic: (line) => diagnostics.push(line as { requestIdentifier?: string }) },
    });
  }, 240_000);
  afterAll(async () => { await system?.stop(); });

  it("shows each user exactly the records of the answer key's visibleTo, and the mock log carries that user's own oid", async () => {
    expect(accounts.length).toBeGreaterThan(0);
    for (const user of users) {
      const token = await system.tokenFor(user);
      const before = system.dynamics.mock.receivedCalls(system.dynamics.runId).length;
      const shownAccounts = await readEveryPage(token, "/api/v1/dynamics/accounts");
      const shownContacts = await readEveryPage(token, "/api/v1/dynamics/contacts");
      expect(shownAccounts.map((item) => item.accountId).sort(), user).toEqual(visibleTo(accounts, user));
      expect(shownContacts.map((item) => item.contactId).sort(), user).toEqual(visibleTo(contacts, user));
      const mine = system.dynamics.mock.receivedCalls(system.dynamics.runId).slice(before);
      expect(mine.length).toBeGreaterThan(0);
      expect(mine.every((entry) => entry.callerOid === user)).toBe(true);
    }
  }, 240_000);

  it("pages of a few items add up to the same records, none lost and none twice", async () => {
    const user = users.find((candidate) => visibleTo(accounts, candidate).length > 3)!;
    const shown = await readEveryPage(await system.tokenFor(user), "/api/v1/dynamics/accounts", 3);
    expect(shown.map((item) => item.accountId).sort()).toEqual(visibleTo(accounts, user));
  }, 120_000);

  it("gives the zero-visibility user 200 with an empty list, not an error and not a count", async () => {
    const zero = users.find((candidate) => visibleTo(accounts, candidate).length === 0 && visibleTo(contacts, candidate).length === 0);
    expect(zero, "the answer key names a user who sees nothing").toBeDefined();
    const before = system.dynamics.mock.receivedCalls(system.dynamics.runId).length;
    const reply = await call(await system.tokenFor(zero!), "/api/v1/dynamics/contacts");
    expect(reply.status).toBe(200);
    expect(reply.json()).toStrictEqual({ items: [], nextPageToken: null });
    const mine = system.dynamics.mock.receivedCalls(system.dynamics.runId).slice(before);
    expect(mine).toHaveLength(1);
    expect(mine[0].callerOid).toBe(zero);
  }, 120_000);

  it("hides the access plants from U1 (404 on a read, absent from the list) and shows both to U2", async () => {
    // The access plants are the two contacts held at the sensitive level (data-model §8): a general-level user cannot see them.
    const planted = contacts.filter((record) => record.sensitivity === "sensitive");
    expect(planted).toHaveLength(2);
    const viewer = users.find((candidate) => planted.every((record) => keyOf(record).withTestOnlyCatalogueView.visibleTo!.includes(candidate)));
    const stranger = users.find((candidate) => planted.every((record) => keyOf(record).withTestOnlyCatalogueView.notVisibleTo!.includes(candidate)));
    expect(viewer, "U2").toBeDefined();
    expect(stranger, "U1").toBeDefined();
    const strangerToken = await system.tokenFor(stranger!);
    const viewerToken = await system.tokenFor(viewer!);
    for (const record of planted) {
      const hidden = await call(strangerToken, `/api/v1/dynamics/contacts/${idOf(record)}`);
      expect(hidden.status).toBe(404);
      expect(problems("Problem", hidden.json())).toEqual([]);
      const shown = await call(viewerToken, `/api/v1/dynamics/contacts/${idOf(record)}`);
      expect(shown.status).toBe(200);
      expect(problems("DynamicsContact", shown.json())).toEqual([]);
    }
    // A contact that does not exist gives the same 404 body as a hidden one.
    const missing = await call(strangerToken, "/api/v1/dynamics/contacts/5eed0392-0000-4000-8000-0000000fffff");
    const hidden = await call(strangerToken, `/api/v1/dynamics/contacts/${idOf(planted[0])}`);
    expect({ ...(missing.json() as object), requestId: "x" }).toEqual({ ...(hidden.json() as object), requestId: "x" });
  }, 120_000);

  it("returns each out-of-date contact with the title Dynamics 365 holds, not the hub's", async () => {
    const outOfDate = contacts.filter((record) => keyOf(record).withTestOnlyCatalogueView.titleOutOfDate === true);
    expect(outOfDate.length).toBeGreaterThan(0);
    for (const record of outOfDate) {
      const user = keyOf(record).withTestOnlyCatalogueView.visibleTo![0];
      const reply = await call(await system.tokenFor(user), `/api/v1/dynamics/contacts/${idOf(record)}`);
      expect(reply.status).toBe(200);
      const title = (reply.json() as { positionTitle?: string }).positionTitle;
      expect(title).toBe(record.realInterfaceForm.jobtitle);
      expect(title).not.toBe(keyOf(record).withTestOnlyCatalogueView.hubCurrentTitle);
    }
  }, 120_000);

  it("writes no access-log row to the record store while it reads (the routes only read: FR-018)", async () => {
    const token = await system.tokenFor(users[0]);
    const accessRowsBefore = system.records.accessLogRows().length;
    await call(token, "/api/v1/dynamics/accounts");
    expect(system.records.accessLogRows()).toHaveLength(accessRowsBefore);
  }, 120_000);

  it("T-RID-01 [FR-014] one X-Request-Id is in the hub's log, the connector's diagnostic and the mock's log", async () => {
    const token = await system.tokenFor(users[0]);
    // The hub writes its sign-in log to standard output, in this process.
    const written: string[] = [];
    const spy = vi.spyOn(process.stdout, "write").mockImplementation((chunk: string | Uint8Array) => { written.push(String(chunk)); return true; });
    const reply = await call(token, "/api/v1/dynamics/contacts", { "x-request-id": REQUEST_ID }).finally(() => spy.mockRestore());
    expect(reply.status).toBe(200);
    expect(reply.headers["x-request-id"]).toBe(REQUEST_ID);
    expect(written.some((line) => line.includes("sign_in.succeeded") && line.includes(REQUEST_ID))).toBe(true);
    expect(diagnostics.some((line) => line.requestIdentifier === REQUEST_ID)).toBe(true);
    expect(system.dynamics.mock.receivedCalls(system.dynamics.runId).map((entry) => entry.requestId)).toContain(REQUEST_ID);
  }, 120_000);

  it("T-CTR-03 [NFR-INT-07] replies of status 200, 400, 401, 404, 429, 502, 503 and 504 fit the contract, undeclared properties refused", async () => {
    const user = users.find((candidate) => visibleTo(accounts, candidate).length > 0)!;
    const token = await system.tokenFor(user);
    const accountId = visibleTo(accounts, user)[0];
    const seen = new Set<number>();
    const check = (reply: { status: number; json(): unknown }, schema: string) => {
      seen.add(reply.status);
      expect(problems(schema, reply.json()), `${reply.status} ${schema}`).toEqual([]);
    };
    check(await call(token, "/api/v1/dynamics/accounts"), "AccountPage");
    check(await call(token, "/api/v1/dynamics/contacts"), "ContactPage");
    check(await call(token, `/api/v1/dynamics/accounts/${accountId}`), "DynamicsAccount");
    for (const bad of ["/api/v1/dynamics/accounts?pageSize=0", "/api/v1/dynamics/accounts?pageSize=51", "/api/v1/dynamics/accounts?pageToken=not-a-token",
      "/api/v1/dynamics/accounts?other=1", "/api/v1/dynamics/accounts/not-a-uuid", `/api/v1/dynamics/accounts/${accountId}?x=1`]) {
      const reply = await call(token, bad);
      expect(reply.status, bad).toBe(400);
      check(reply, "Problem");
    }
    check(await call(undefined, "/api/v1/dynamics/accounts"), "Problem");
    check(await call(token, "/api/v1/dynamics/accounts/5eed0391-0000-4000-8000-0000000fffff"), "Problem");
    const faults: Array<[string, number]> = [["throttled", 429], ["bad_data", 502], ["down", 503], ["slow", 504]];
    for (const [fault, status] of faults) {
      system.setMockFault(system.dynamics.runId, fault as "throttled");
      const reply = await call(token, "/api/v1/dynamics/accounts");
      system.setMockFault(system.dynamics.runId, "none");
      expect(reply.status, fault).toBe(status);
      check(reply, "Problem");
      if (status === 429) expect(Number(reply.headers["retry-after"])).toBeGreaterThanOrEqual(1);
    }
    expect([...seen].sort()).toEqual([200, 400, 401, 404, 429, 502, 503, 504]);
  }, 240_000);
});
