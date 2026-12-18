// F-039 T021 (T-MCK-02 to T-MCK-06, T-CTR-01, T-SEED-03; FR-002, FR-019 to FR-025, NFR-INT-09, NFR-INT-11, SIM-MCK-05,
// SIM-MCK-06, SIM-MCK-07, SIM-MCK-15 to SIM-MCK-17, SIM-M365-01, -02, -04, -05): the Dynamics 365 mock refuses every token
// but a user's, gives each user exactly the seed's view, copies the contract, and fails in the five agreed ways.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  ACCOUNTS_PATH, ACCOUNT_SELECT, CONTACTS_PATH, DYNAMICS_CONTRACT, callDynamics, contractProblems, createStandaloneIdentity,
  readEveryPage, realLookingToken, seedsFolderWithEdit, startDynamicsMockAlone, type RunningDynamicsMock,
} from "../helpers/f039-mock-harness";

interface SeedRecord {
  itemId: string;
  kind: string;
  sensitivity?: string;
  responsiblePersonId: string;
  permittedViewers: string[];
  realInterfaceForm: Record<string, unknown>;
  mockSeedForm: Record<string, unknown>;
}

const seedRecords = (JSON.parse(readFileSync("data/synthetic/seeds/sys-015.json", "utf8")) as { records: SeedRecord[] }).records;
const realItems = seedRecords.filter((record) => record.mockSeedForm.faultFixtureId === undefined);
const accounts = realItems.filter((record) => record.kind === "dynamics-account");
const contacts = realItems.filter((record) => record.kind === "dynamics-contact");
const seededUsers = [...new Set(realItems.flatMap((record) => record.permittedViewers))];
const OUTSIDER = "0e5a1000-0000-5000-8000-ffffffffffff";
const OTHER_ID = "00000000-0000-4000-8000-000000000000";

let running: RunningDynamicsMock;
beforeAll(async () => { running = await startDynamicsMockAlone({ slowDelayMilliseconds: 50, retryAfterSeconds: 1 }); });
afterAll(async () => { await running.close(); });
beforeEach(() => { running.manager.setFault(running.runId, "none"); });

const asUser = (hubUserId: string) => ({ token: running.identity.userToken(hubUserId) });
const idsOf = (rows: Array<Record<string, unknown>>, key: string) => rows.map((row) => String(row[key])).sort();
const seededIds = (items: SeedRecord[], viewer: string, key: string) =>
  items.filter((item) => item.permittedViewers.includes(viewer)).map((item) => String(item.realInterfaceForm[key])).sort();

describe("T-MCK-02 DYN-01 only a user's token from the identity mock is accepted", () => {
  it.each([
    ["no token", () => ({})],
    ["a token signed by other keys", () => ({ token: running.identity.foreignToken(seededUsers[0]) })],
    ["a real-looking token", () => ({ token: realLookingToken() })],
    ["an application token", () => ({ token: running.identity.appToken("srih-sim-portal-reader") })],
    ["a token that is not a token", () => ({ token: ["not", "a", "token"].join("-") })],
  ])("%s gives 401 in the OData error format", async (_name, options) => {
    const reply = await callDynamics(running, ACCOUNTS_PATH, options());
    expect(reply.status).toBe(401);
    expect(contractProblems(DYNAMICS_CONTRACT, "ODataError", reply.json)).toEqual([]);
    // The refusal must not give any record.
    expect(reply.json.value).toBeUndefined();
  });
});

describe("T-MCK-03 DYN-02 each user gets exactly the seed's view", () => {
  it("has users and records to test with", () => {
    expect(accounts).toHaveLength(10);
    expect(contacts).toHaveLength(40);
    expect(seededUsers.length).toBeGreaterThan(1);
  });

  it("lists, over all pages, the accounts and contacts whose permittedViewers hold the caller, for every seeded user", async () => {
    for (const user of seededUsers) {
      const listedAccounts = await readEveryPage(running, `${ACCOUNTS_PATH}`, asUser(user));
      const listedContacts = await readEveryPage(running, CONTACTS_PATH, { ...asUser(user), prefer: "odata.maxpagesize=7" });
      expect(idsOf(listedAccounts, "accountid"), user).toEqual(seededIds(accounts, user, "accountid"));
      expect(idsOf(listedContacts, "contactid"), user).toEqual(seededIds(contacts, user, "contactid"));
    }
  });

  it("gives a user the seed's columns and values, nothing more", async () => {
    const user = seededUsers[0];
    const visible = accounts.find((account) => account.permittedViewers.includes(user))!;
    const reply = await callDynamics(running, `/api/data/v9.2/accounts(${String(visible.realInterfaceForm.accountid)})?$select=${ACCOUNT_SELECT}`, asUser(user));
    expect(reply.status).toBe(200);
    const { "@odata.etag": _etag, "@odata.context": _context, ...columns } = reply.json;
    expect(columns).toEqual(visible.realInterfaceForm);
  });

  it("gives a stranger no records, and a hidden record and a missing one the same 404", async () => {
    expect((await readEveryPage(running, ACCOUNTS_PATH, asUser(OUTSIDER)))).toEqual([]);
    const hidden = [...accounts, ...contacts].find((item) => !item.permittedViewers.includes(seededUsers[0]));
    const hiddenToSomeone = hidden ?? accounts[0];
    const hiddenPath = (item: SeedRecord) => item.kind === "dynamics-account"
      ? `/api/data/v9.2/accounts(${String(item.realInterfaceForm.accountid)})?$select=${ACCOUNT_SELECT}`
      : `/api/data/v9.2/contacts(${String(item.realInterfaceForm.contactid)})?$select=${CONTACTS_PATH.split("$select=")[1]}`;
    const refused = await callDynamics(running, hiddenPath(hiddenToSomeone), asUser(OUTSIDER));
    const missing = await callDynamics(running, `/api/data/v9.2/accounts(${OTHER_ID})?$select=${ACCOUNT_SELECT}`, asUser(OUTSIDER));
    expect(refused.status).toBe(404);
    expect(missing.status).toBe(404);
    expect(refused.text).toBe(missing.text);
    expect(contractProblems(DYNAMICS_CONTRACT, "ODataError", refused.json)).toEqual([]);
  });
});

describe("edge case (P7) an item with no readable sensitivity is treated as the most restrictive level", () => {
  it("is given only to its responsible person; everyone else gets the same 404 as for a hidden item", async () => {
    const target = accounts[0];
    const folder = seedsFolderWithEdit((seed) => {
      const record = seed.records.find((candidate) => candidate.itemId === target.itemId)!;
      delete record.sensitivity;
    });
    const copy = await startDynamicsMockAlone({ seedsFolder: folder });
    try {
      const path = `/api/data/v9.2/accounts(${String(target.realInterfaceForm.accountid)})?$select=${ACCOUNT_SELECT}`;
      const others = target.permittedViewers.filter((viewer) => viewer !== target.responsiblePersonId);
      expect(others.length).toBeGreaterThan(0);
      expect((await callDynamics(copy, path, { token: copy.identity.userToken(target.responsiblePersonId) })).status).toBe(200);
      const missing = await callDynamics(copy, `/api/data/v9.2/accounts(${OTHER_ID})?$select=${ACCOUNT_SELECT}`, { token: copy.identity.userToken(others[0]) });
      for (const viewer of others) {
        const reply = await callDynamics(copy, path, { token: copy.identity.userToken(viewer) });
        expect(reply.status, viewer).toBe(404);
        expect(reply.text).toBe(missing.text);
      }
      const listed = await readEveryPage(copy, ACCOUNTS_PATH, { token: copy.identity.userToken(others[0]) });
      expect(listed.map((row) => row.accountid)).not.toContain(target.realInterfaceForm.accountid);
    } finally {
      await copy.close();
    }
  });
});

describe("T-MCK-04 the five fault modes", () => {
  const user = seededUsers[0];
  const list = () => callDynamics(running, ACCOUNTS_PATH, asUser(user));

  it("down gives 503 with an OData error", async () => {
    running.manager.setFault(running.runId, "down");
    const reply = await list();
    expect(reply.status).toBe(503);
    expect(contractProblems(DYNAMICS_CONTRACT, "ODataError", reply.json)).toEqual([]);
  });

  it("throttled gives 429 with Retry-After and the OData error", async () => {
    running.manager.setFault(running.runId, "throttled");
    const reply = await list();
    expect(reply.status).toBe(429);
    expect(Number(reply.headers["retry-after"])).toBeGreaterThan(0);
    expect(contractProblems(DYNAMICS_CONTRACT, "ODataError", reply.json)).toEqual([]);
  });

  it("slow answers correctly after the wait", async () => {
    running.manager.setFault(running.runId, "slow");
    const startedAt = Date.now();
    const reply = await list();
    expect(Date.now() - startedAt).toBeGreaterThanOrEqual(50);
    expect(reply.status).toBe(200);
  });

  it("bad data is a 200 whose body is not valid JSON", async () => {
    running.manager.setFault(running.runId, "bad_data");
    const reply = await list();
    expect(reply.status).toBe(200);
    expect(reply.json).toBeUndefined();
    expect(() => JSON.parse(reply.text)).toThrow();
  });

  it("duplicate repeats an item on two pages", async () => {
    running.manager.setFault(running.runId, "duplicate");
    const everyone = seededUsers.find((candidate) => accounts.every((account) => account.permittedViewers.includes(candidate))) ?? user;
    const rows = await readEveryPage(running, ACCOUNTS_PATH, { ...asUser(everyone), prefer: "odata.maxpagesize=3" });
    const counts = new Map<string, number>();
    for (const row of rows) counts.set(String(row.accountid), (counts.get(String(row.accountid)) ?? 0) + 1);
    expect([...counts.values()].filter((count) => count === 2)).toHaveLength(1);
    expect(rows.length).toBe(seededIds(accounts, everyone, "accountid").length + 1);
  });
});

describe("T-CTR-01 every reply fits the contract, with no undeclared property", () => {
  const user = seededUsers[0];
  it("a page of accounts and a page of contacts", async () => {
    const accountPage = await callDynamics(running, ACCOUNTS_PATH, { ...asUser(user), prefer: "odata.maxpagesize=2" });
    expect(accountPage.status).toBe(200);
    expect(accountPage.headers["preference-applied"]).toBe("odata.maxpagesize=2");
    expect(contractProblems(DYNAMICS_CONTRACT, "AccountPage", accountPage.json)).toEqual([]);
    const contactPage = await callDynamics(running, CONTACTS_PATH, { ...asUser(user), prefer: "odata.maxpagesize=5" });
    expect(contractProblems(DYNAMICS_CONTRACT, "ContactPage", contactPage.json)).toEqual([]);
  });

  it("a single account and a single contact", async () => {
    const account = accounts.find((item) => item.permittedViewers.includes(user))!;
    const contact = contacts.find((item) => item.permittedViewers.includes(user))!;
    const readAccount = await callDynamics(running, `/api/data/v9.2/accounts(${String(account.realInterfaceForm.accountid)})?$select=${ACCOUNT_SELECT}`, asUser(user));
    const readContact = await callDynamics(running, `/api/data/v9.2/contacts(${String(contact.realInterfaceForm.contactid)})?$select=${CONTACTS_PATH.split("$select=")[1]}`, asUser(user));
    expect(contractProblems(DYNAMICS_CONTRACT, "Account", readAccount.json)).toEqual([]);
    expect(contractProblems(DYNAMICS_CONTRACT, "Contact", readContact.json)).toEqual([]);
  });

  it("the next link stays on the mock's own address", async () => {
    const page = await callDynamics(running, ACCOUNTS_PATH, { ...asUser(user), prefer: "odata.maxpagesize=1" });
    expect(String(page.json["@odata.nextLink"]).startsWith(`${running.url}/api/data/v9.2/accounts?`)).toBe(true);
  });

  it.each([
    ["a $select that is not the mapped columns (DYN-03)", () => callDynamics(running, "/api/data/v9.2/accounts?$select=accountid,name,revenue", asUser(user)), 400],
    ["no $select (DYN-03)", () => callDynamics(running, "/api/data/v9.2/accounts", asUser(user)), 400],
    ["a page size over 100 (DYN-04)", () => callDynamics(running, ACCOUNTS_PATH, { ...asUser(user), prefer: "odata.maxpagesize=101" }), 400],
    ["a call with no request id", () => callDynamics(running, ACCOUNTS_PATH, { ...asUser(user), requestId: null }), 400],
    ["a call with a wrong OData version", () => callDynamics(running, ACCOUNTS_PATH, { ...asUser(user), odataVersion: "3.0" }), 400],
    ["an id that is not an id", () => callDynamics(running, `/api/data/v9.2/accounts(abc)?$select=${ACCOUNT_SELECT}`, asUser(user)), 400],
    ["another entity set (DYN-05)", () => callDynamics(running, "/api/data/v9.2/opportunities?$select=name", asUser(user)), 404],
    ["a POST (DYN-05)", () => callDynamics(running, ACCOUNTS_PATH, asUser(user), "POST"), 405],
    ["a PATCH (DYN-05)", () => callDynamics(running, `/api/data/v9.2/accounts(${OTHER_ID})`, asUser(user), "PATCH"), 405],
    ["a DELETE (DYN-05)", () => callDynamics(running, `/api/data/v9.2/accounts(${OTHER_ID})`, asUser(user), "DELETE"), 405],
  ])("%s is %i in the OData error format", async (_name, call, status) => {
    const reply = await call();
    expect(reply.status).toBe(status);
    expect(contractProblems(DYNAMICS_CONTRACT, "ODataError", reply.json)).toEqual([]);
  });
});

describe("T-MCK-05 and T-MCK-06 status page, request log and reset (DYN-06)", () => {
  it("keeps each call's method, path, query, caller and request id, and never a token", async () => {
    running.mock.resetRun(running.runId);
    const user = seededUsers[0];
    const token = running.identity.userToken(user);
    const requestId = "6f1c2c2e-0c53-4d0b-9a60-1d0e9b1f2a77";
    await callDynamics(running, ACCOUNTS_PATH, { token, requestId });
    await callDynamics(running, ACCOUNTS_PATH, {});
    const calls = running.mock.receivedCalls(running.runId);
    expect(calls).toHaveLength(2);
    expect(calls[0]).toMatchObject({ method: "GET", path: "/api/data/v9.2/accounts", callerOid: user, requestId, status: 200 });
    expect(calls[0].query).toEqual([["$select", ACCOUNT_SELECT]]);
    expect(calls[1]).toMatchObject({ status: 401 });
    expect(calls[1].callerOid).toBeUndefined();
    expect(JSON.stringify(calls)).not.toContain(token);
    expect(running.mock.statusView(running.runId)).toMatchObject({ faultMode: "none", accountCount: 10, contactCount: 40, callsReceived: 2, refusedCalls: 1 });
  });

  it("goes back to the seed with an empty log on reset", async () => {
    await callDynamics(running, ACCOUNTS_PATH, asUser(seededUsers[0]));
    running.manager.setFault(running.runId, "down");
    expect(running.mock.resetRun(running.runId)).toBe(true);
    expect(running.mock.receivedCalls(running.runId)).toEqual([]);
    expect(running.mock.statusView(running.runId).faultMode).toBe("none");
  });
});

describe("T-MCK-06 the description", () => {
  it("states its version, the copied interface version and what it leaves out", () => {
    const description = running.mock.describe();
    expect(description.mockVersion).toBe("dynamics-365-mock 1.0.0");
    expect(description.copies).toContain("v9.2");
    expect(description.copies).toContain("dynamics-365-webapi.openapi.yaml 1.0.0");
    expect(description.rules.map((rule) => rule.id)).toEqual(["DYN-01", "DYN-02", "DYN-03", "DYN-04", "DYN-05", "DYN-06"]);
    expect(description.leftOut.join(" ")).toMatch(/security roles/i);
    expect(description.leftOut.join(" ")).toMatch(/\$filter/);
    expect(description.leftOut.join(" ")).toMatch(/create, update, delete/i);
  });
});

describe("T-SEED-03 a seed from another pack version is refused", () => {
  it("does not make a run, so the mock does not serve", async () => {
    const folder = seedsFolderWithEdit((seed) => { seed.packVersion = "0.0.1"; });
    await expect(startDynamicsMockAlone({ seedsFolder: folder, identity: createStandaloneIdentity() })).rejects.toThrow(/pack version/);
  });
});
