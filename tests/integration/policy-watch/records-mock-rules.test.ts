// F-045 T006 (T-SVC-03, RS-W1 to RS-W6; FR-001, FR-002, FR-008, NFR-SEC-A11; record-store-f045-delta.md section 2): the rules
// of the records mock for the policy watch. The mock is called directly, never through CON-08, so a connector bug cannot
// hide a rule bug. A copy of the rules: early warning only (NFR-INT-11); real enforcement is the sandbox hand-off (T110).
//   RS-W1  the watch persona's exact allow list, refused before the store is read
//   RS-W2  only the persona writes watch items; fixed fields never change; nobody archives or deletes one
//   RS-W3  one watch item per (sourceId, sourceItemId)
//   RS-W4  one decision per (watchItem, targetKind, target); never changed or deleted
//   RS-W5  one active pair row per pair; the receipt's own uniqueness and changeable columns; rows seen by those who see both ends
//   RS-W6  every request log entry names the caller's persona
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resolveSeededUserId } from "../../../data/synthetic/seeded-users";
import { scopeOptionOf, sensitivityOptionOf } from "../../../mocks/record-store/columns";
import { API } from "../../support/records-mock-client";
import { ok } from "../../support/records-model-fixtures";
import { sample } from "../../support/records-samples";
import { LEAD, startRegisterStoreHarness, type RegisterStoreHarness } from "../../support/register-store-harness";

const PERSONA_ID = "MOCK-RECORDS-POLICY-WATCH-PERSONA";
const ITEMS = "srih_watchitems";
const POSITIONS = "srih_watchreadpositions";
const LEAD_ID = resolveSeededUserId(LEAD) as string;
const SOURCE = "SYS-013-feeds-mock";

let harness: RegisterStoreHarness;
beforeAll(async () => { harness = await startRegisterStoreHarness(); });
afterAll(async () => { await harness.close(); });

const run = () => harness.running.run;
const mock = () => harness.running.mock;
const personaToken = () => (run() as unknown as { policyWatchToken: string }).policyWatchToken;
const asPersona = (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) =>
  harness.running.call(undefined, method, path, { credential: personaToken(), body, headers });
const asLead = (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) =>
  harness.running.call(LEAD, method, path, { body, headers });

let counter = 730000;
/** A watch item's store form. Each call takes a new source item id unless one is named. */
const itemBody = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  srih_kind: "consultation", srih_sourceid: SOURCE, srih_sourceitemid: `PACK-ITEM-${(counter += 1)}`, srih_title: "SIMULATED consultation",
  srih_organisationname: "City and Environment Directorate", srih_publishedat: "2026-12-01T01:00:00.000Z",
  srih_link: "https://feeds.example/item", srih_lastseenat: "2026-12-18T01:00:00.000Z",
  srih_scope: scopeOptionOf("network"), srih_sensitivity: sensitivityOptionOf("general"),
  "srih_responsibleperson@odata.bind": `/systemusers(${LEAD_ID})`, ...overrides,
});

/** The version a user must send back to change a row: a user's change is judged against it (RS-11). */
async function etagOf(entitySet: string, id: string): Promise<{ "If-Match": string }> {
  const read = await asLead("GET", `${API}/${entitySet}(${id})?$select=statecode`);
  expect(read.status, JSON.stringify(read.body)).toBe(200);
  return { "If-Match": String(read.headers.etag ?? read.body["@odata.etag"]) };
}

async function personaCreatesItem(overrides: Record<string, unknown> = {}): Promise<string> {
  const id = randomUUID();
  const reply = await asPersona("PATCH", `${API}/${ITEMS}(${id})`, itemBody(overrides), { "If-None-Match": "*" });
  expect(reply.status, JSON.stringify(reply.body)).toBe(204);
  return id;
}

/** An issue and a person made as the lead, in the store, for the pair rows. */
async function baseRecords(sensitivity: "general" | "sensitive" | "restricted" = "general"): Promise<{ issue: string; person: string }> {
  const lead = harness.as(LEAD);
  const issue = ok(await harness.connector.createRecord(lead, "issue", sample.issue({ sensitivity })));
  const person = ok(await harness.connector.createRecord(lead, "person", sample.person()));
  return { issue: issue.id, person: person.id };
}

const pairBody = (item: string, issue: string, overrides: Record<string, unknown> = {}) => ({
  "srih_watchitem@odata.bind": `/${ITEMS}(${item})`, "srih_issue@odata.bind": `/srih_issues(${issue})`, srih_linksource: "by_hand", ...overrides,
});
const decisionBody = (item: string, target: string, overrides: Record<string, unknown> = {}) => ({
  "srih_watchitem@odata.bind": `/${ITEMS}(${item})`, srih_targetkind: "person", srih_target: target, srih_outcome: "rejected", ...overrides,
});
const receiptBody = (item: string, overrides: Record<string, unknown> = {}) => ({
  "srih_watchitem@odata.bind": `/${ITEMS}(${item})`, srih_receiptid: "RCPT-740001A1", srih_lodgedat: "2026-12-10T01:00:00.000Z",
  srih_status: "received", srih_lastcheckedat: "2026-12-10T01:00:00.000Z", ...overrides,
});

describe("RS-52 (RS-W1) the watch persona's exact allow list (fr_001, nfr_sec_a11)", () => {
  it("reads a watch item by source item id and by id, and creates and updates it with the listed fields", async () => {
    const itemId = `PACK-ITEM-${(counter += 1)}`;
    const id = await personaCreatesItem({ srih_sourceitemid: itemId });
    const byKey = await asPersona("GET", `${API}/${ITEMS}?$filter=srih_sourceid eq '${SOURCE}' and srih_sourceitemid eq '${itemId}'`);
    expect(byKey.status, JSON.stringify(byKey.body)).toBe(200);
    expect(byKey.body.value).toHaveLength(1);
    expect((await asPersona("GET", `${API}/${ITEMS}(${id})`)).status).toBe(200);
    const row = mock().readRow(run().runId, ITEMS, id) as Record<string, unknown>;
    const update = await asPersona("PATCH", `${API}/${ITEMS}(${id})`, { srih_title: "SIMULATED title, updated", srih_lastseenat: "2026-12-19T01:00:00.000Z" }, { "If-Match": "*" });
    expect(update.status, JSON.stringify(update.body)).toBe(204);
    expect((mock().readRow(run().runId, ITEMS, id) as Record<string, unknown>).srih_title).toBe("SIMULATED title, updated");
    expect(row.srih_title).toBe("SIMULATED consultation");
  });

  it("reads, creates and updates its own read position", async () => {
    const id = randomUUID();
    const body = { srih_sourceid: SOURCE, srih_feed: "policy_items", srih_lastattemptat: "2026-12-18T01:00:00.000Z", srih_lastoutcome: "failed", srih_scope: scopeOptionOf("network"), srih_sensitivity: sensitivityOptionOf("general") };
    expect((await asPersona("PATCH", `${API}/${POSITIONS}(${id})`, body, { "If-None-Match": "*" })).status).toBe(204);
    expect((await asPersona("PATCH", `${API}/${POSITIONS}(${id})`, { srih_lastoutcome: "succeeded", srih_lastsuccessat: "2026-12-18T01:00:00.000Z" }, { "If-Match": "*" })).status).toBe(204);
    const read = await asPersona("GET", `${API}/${POSITIONS}?$filter=srih_sourceid eq '${SOURCE}' and srih_feed eq 'policy_items'`);
    expect(read.status).toBe(200);
    expect(read.body.value.length).toBeGreaterThan(0);
  });

  it.each([
    ["contacts"], ["accounts"], ["srih_issues"], ["srih_links"], ["srih_watchreceipts"], ["srih_watchdecisions"], ["srih_watchitemissues"],
  ])("fr_001 a read of %s is 403 and returns no rows", async (entitySet) => {
    const reply = await asPersona("GET", `${API}/${entitySet}`);
    expect(reply.status).toBe(403);
    expect(reply.body.value).toBeUndefined();
  });

  it("is refused a filter on another column, an $expand, a list with no key filter, and an action", async () => {
    const replies = await Promise.all([
      asPersona("GET", `${API}/${ITEMS}?$filter=srih_title eq 'x'`),
      asPersona("GET", `${API}/${ITEMS}?$expand=srih_watchitem_x`),
      asPersona("GET", `${API}/${ITEMS}`),
      asPersona("POST", `${API}/${ITEMS}(${randomUUID()})/Microsoft.Dynamics.CRM.srih_ChangeScopeAndSensitivity`, {}),
      asPersona("GET", `${API}/${POSITIONS}`),
    ]);
    expect(replies.map((reply) => reply.status)).toEqual([403, 403, 403, 403, 403]);
  });

  it("is refused a write of a column outside the listed fields, and a write to another table", async () => {
    const id = await personaCreatesItem();
    expect((await asPersona("PATCH", `${API}/${ITEMS}(${id})`, { srih_notacolumn: 1 }, { "If-Match": "*" })).status).toBe(403);
    expect((await asPersona("PATCH", `${API}/${ITEMS}(${id})`, { statecode: 1 }, { "If-Match": "*" })).status).toBe(403);
    const target = await asPersona("PATCH", `${API}/srih_watchreceipts(${randomUUID()})`, receiptBody(id), { "If-None-Match": "*" });
    expect(target.status).toBe(403);
    expect(mock().rowCount(run().runId, "srih_watchreceipts")).toBe(0);
  });
});

describe("RS-53 (RS-W2) and RS-54 (RS-W3) watch item writes (fr_001, fr_002)", () => {
  it("a user token cannot create or update a watch item (403)", async () => {
    const id = await personaCreatesItem();
    const create = await asLead("PATCH", `${API}/${ITEMS}(${randomUUID()})`, itemBody(), { "If-None-Match": "*" });
    const update = await asLead("PATCH", `${API}/${ITEMS}(${id})`, { srih_title: "Changed by a user" }, { "If-Match": "*" });
    expect([create.status, update.status]).toEqual([403, 403]);
    expect((mock().readRow(run().runId, ITEMS, id) as Record<string, unknown>).srih_title).toBe("SIMULATED consultation");
  });

  it.each([
    ["scope", { srih_scope: scopeOptionOf("hub-wide") }],
    ["sensitivity", { srih_sensitivity: sensitivityOptionOf("restricted") }],
    ["responsiblePerson", { "srih_responsibleperson@odata.bind": `/systemusers(${randomUUID()})` }],
    ["sourceId", { srih_sourceid: "SYS-023-portal-mock" }],
    ["sourceItemId", { srih_sourceitemid: "PACK-ITEM-739999" }],
  ])("a changed %s is 400 and nothing changes", async (_name, change) => {
    const id = await personaCreatesItem();
    const before = { ...(mock().readRow(run().runId, ITEMS, id) as Record<string, unknown>) };
    const reply = await asPersona("PATCH", `${API}/${ITEMS}(${id})`, change, { "If-Match": "*" });
    expect(reply.status).toBe(400);
    expect(mock().readRow(run().runId, ITEMS, id)).toEqual(before);
  });

  it("a write that sends the stored fixed values again is accepted", async () => {
    const id = await personaCreatesItem();
    const reply = await asPersona("PATCH", `${API}/${ITEMS}(${id})`, { srih_scope: scopeOptionOf("network"), srih_title: "Same scope, new title" }, { "If-Match": "*" });
    expect(reply.status, JSON.stringify(reply.body)).toBe(204);
  });

  it("nobody archives or deletes a watch item", async () => {
    const id = await personaCreatesItem();
    const replies = [
      await asPersona("PATCH", `${API}/${ITEMS}(${id})`, { statecode: 1 }, { "If-Match": "*" }),
      await asPersona("DELETE", `${API}/${ITEMS}(${id})`),
      await asLead("PATCH", `${API}/${ITEMS}(${id})`, { statecode: 1 }, { "If-Match": "*" }),
      await asLead("DELETE", `${API}/${ITEMS}(${id})`),
    ];
    expect(replies.map((reply) => reply.status)).toEqual([403, 403, 403, 403]);
    expect(mock().readRow(run().runId, ITEMS, id)).toBeDefined();
  });

  it("a repeated (sourceId, sourceItemId) create is 412 and adds no row", async () => {
    const itemId = `PACK-ITEM-${(counter += 1)}`;
    await personaCreatesItem({ srih_sourceitemid: itemId });
    const count = mock().rowCount(run().runId, ITEMS);
    const again = await asPersona("PATCH", `${API}/${ITEMS}(${randomUUID()})`, itemBody({ srih_sourceitemid: itemId }), { "If-None-Match": "*" });
    expect(again.status).toBe(412);
    expect(mock().rowCount(run().runId, ITEMS)).toBe(count);
  });
});

describe("RS-55 (RS-W4) one decision per pair (fr_008)", () => {
  it("a second decision for one (watchItem, targetKind, target) is 412 duplicate_decision; decisions never change or go", async () => {
    const item = await personaCreatesItem();
    const { person } = await baseRecords();
    const first = randomUUID();
    expect((await asLead("PATCH", `${API}/srih_watchdecisions(${first})`, decisionBody(item, person), { "If-None-Match": "*" })).status).toBe(204);
    const stored = mock().readRow(run().runId, "srih_watchdecisions", first) as Record<string, unknown>;
    expect(stored._srih_decidedby_value).toBe(LEAD_ID);
    expect(stored.srih_decidedon).toBeTruthy();

    const second = await asLead("PATCH", `${API}/srih_watchdecisions(${randomUUID()})`, decisionBody(item, person, { srih_outcome: "accepted" }), { "If-None-Match": "*" });
    expect(second.status).toBe(412);
    expect(JSON.stringify(second.body)).toContain("duplicate_decision");
    const change = await asLead("PATCH", `${API}/srih_watchdecisions(${first})`, { srih_outcome: "accepted" }, { "If-Match": "*" });
    const removal = await asLead("DELETE", `${API}/srih_watchdecisions(${first})`);
    expect([change.status, removal.status]).toEqual([403, 403]);
    expect((mock().readRow(run().runId, "srih_watchdecisions", first) as Record<string, unknown>).srih_outcome).toBe("rejected");
  });

  it("the same target for another watch item, and another target for the same item, are both accepted", async () => {
    const [first, second] = [await personaCreatesItem(), await personaCreatesItem()];
    const { person } = await baseRecords();
    const other = (await baseRecords()).person;
    expect((await asLead("PATCH", `${API}/srih_watchdecisions(${randomUUID()})`, decisionBody(first, person), { "If-None-Match": "*" })).status).toBe(204);
    expect((await asLead("PATCH", `${API}/srih_watchdecisions(${randomUUID()})`, decisionBody(second, person), { "If-None-Match": "*" })).status).toBe(204);
    expect((await asLead("PATCH", `${API}/srih_watchdecisions(${randomUUID()})`, decisionBody(first, other), { "If-None-Match": "*" })).status).toBe(204);
  });
});

describe("RS-56 (RS-W5) pair rows, receipts and watch links (fr_008, fr_010)", () => {
  it("one active pair row per pair (412); only state to archived changes, and the store sets removedBy and removedOn", async () => {
    const item = await personaCreatesItem();
    const { issue } = await baseRecords();
    const first = randomUUID();
    expect((await asLead("PATCH", `${API}/srih_watchitemissues(${first})`, pairBody(item, issue), { "If-None-Match": "*" })).status).toBe(204);
    const stored = mock().readRow(run().runId, "srih_watchitemissues", first) as Record<string, unknown>;
    expect(stored._srih_linkedby_value).toBe(LEAD_ID);
    expect((await asLead("PATCH", `${API}/srih_watchitemissues(${randomUUID()})`, pairBody(item, issue), { "If-None-Match": "*" })).status).toBe(412);

    expect((await asLead("PATCH", `${API}/srih_watchitemissues(${first})`, { srih_linksource: "suggestion" }, await etagOf("srih_watchitemissues", first))).status).toBe(400);
    const archive = await asLead("PATCH", `${API}/srih_watchitemissues(${first})`, { statecode: 1 }, await etagOf("srih_watchitemissues", first));
    expect(archive.status, JSON.stringify(archive.body)).toBe(204);
    const archived = mock().readRow(run().runId, "srih_watchitemissues", first) as Record<string, unknown>;
    expect(archived._srih_removedby_value).toBe(LEAD_ID);
    expect(archived.srih_removedon).toBeTruthy();
    // After the first is archived, the pair may be linked again.
    expect((await asLead("PATCH", `${API}/srih_watchitemissues(${randomUUID()})`, pairBody(item, issue), { "If-None-Match": "*" })).status).toBe(204);
  });

  it("a pair row is returned only to a caller who may open both ends (404 otherwise)", async () => {
    const item = await personaCreatesItem();
    const { issue } = await baseRecords("restricted");
    const pair = randomUUID();
    expect((await asLead("PATCH", `${API}/srih_watchitemissues(${pair})`, pairBody(item, issue), { "If-None-Match": "*" })).status).toBe(204);
    const read = `${API}/srih_watchitemissues(${pair})?$select=srih_linksource`;
    expect((await asLead("GET", read)).status).toBe(200);
    // SEED-USER-001 is a Network engager cleared to sensitive, so the restricted issue end hides the whole pair from them.
    expect((await harness.running.call("SEED-USER-001", "GET", read)).status).toBe(404);
  });

  it("a receipt is unique on (watchItem, receiptId) and only status, lastCheckedAt and statusStoredBy change", async () => {
    const item = await personaCreatesItem();
    const first = randomUUID();
    expect((await asLead("PATCH", `${API}/srih_watchreceipts(${first})`, receiptBody(item), { "If-None-Match": "*" })).status).toBe(204);
    expect((await asLead("PATCH", `${API}/srih_watchreceipts(${randomUUID()})`, receiptBody(item), { "If-None-Match": "*" })).status).toBe(412);
    const other = await personaCreatesItem();
    expect((await asLead("PATCH", `${API}/srih_watchreceipts(${randomUUID()})`, receiptBody(other), { "If-None-Match": "*" })).status).toBe(204);

    const changed = await asLead("PATCH", `${API}/srih_watchreceipts(${first})`, {
      srih_status: "under_review", srih_lastcheckedat: "2026-12-11T01:00:00.000Z", "srih_statusstoredby@odata.bind": `/systemusers(${LEAD_ID})`,
    }, await etagOf("srih_watchreceipts", first));
    expect(changed.status, JSON.stringify(changed.body)).toBe(204);
    expect((await asLead("PATCH", `${API}/srih_watchreceipts(${first})`, { srih_receiptid: "RCPT-740001B2" }, await etagOf("srih_watchreceipts", first))).status).toBe(400);
    expect((await asLead("PATCH", `${API}/srih_watchreceipts(${first})`, { srih_lodgedat: "2026-12-12T01:00:00.000Z" }, await etagOf("srih_watchreceipts", first))).status).toBe(400);
  });

  it("a person link to a watch item may be archived (CR-F045-01)", async () => {
    const item = await personaCreatesItem();
    const { person } = await baseRecords();
    const role = mock().readRows(run().runId, "srih_roles").find((row) => row.srih_side === "stakeholder") as Record<string, unknown>;
    const link = randomUUID();
    const made = await asLead("PATCH", `${API}/srih_links(${link})`, {
      "srih_person@odata.bind": `/contacts(${person})`, "srih_artefact@odata.bind": `/${ITEMS}(${item})`,
      "srih_role@odata.bind": `/srih_roles(${role.srih_roleid})`, srih_rolesource: "user", srih_linktype: "mentioned",
    }, { "If-None-Match": "*" });
    expect(made.status, JSON.stringify(made.body)).toBe(204);
    const archived = await asLead("PATCH", `${API}/srih_links(${link})`, { statecode: 1 }, await etagOf("srih_links", link));
    expect(archived.status, JSON.stringify(archived.body)).toBe(204);
  });
});

describe("RS-57 (RS-W6) the caller's persona is in every request log entry (fr_001, nfr_sec_a11)", () => {
  it("each call the persona makes is logged with the persona id, and a user's call with the user's id", async () => {
    const log = () => (harness.running.manager.status(run().runId)?.requestLog ?? []) as Array<{ persona?: string; requestIdentifier: string }>;
    const before = log().length;
    await asPersona("GET", `${API}/contacts`);
    await asPersona("GET", `${API}/${ITEMS}?$filter=srih_sourceid eq '${SOURCE}' and srih_sourceitemid eq 'PACK-ITEM-739998'`);
    await asLead("GET", `${API}/${ITEMS}?$top=1`);
    const added = log().slice(before);
    expect(added.map((entry) => entry.persona)).toEqual([PERSONA_ID, PERSONA_ID, expect.not.stringMatching(PERSONA_ID)]);
    expect(added[2].persona).toBeTruthy();
  });
});
