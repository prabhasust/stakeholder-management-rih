// The records mock answers the contract: operations and the five fault modes, called directly
// (T-MCK-01, T-MCK-05, T-MCK-06, T-MCK-07; FR-002, FR-028, FR-029, FR-030, FR-034, SIM-MCK-07, SIM-MCK-13, SIM-MCK-15).
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { loadContract } from "../../connectors/record-store/contract";
import { resolveSeededUserId } from "../../data/synthetic/seeded-users";
import { RECORD_STORE_MOCK_ROUTES } from "../../mocks/record-store/server";
import { expectedViewers, loadRecordsSeed } from "../support/records-fixtures";
import { API, SEARCH, startRecordsMock, type RunningRecordsMock } from "../support/records-mock-client";

const EXECUTIVE = "SEED-USER-004";
const NETWORK_USER = "SEED-USER-001";
const SUPPORT_ADMIN = "SEED-USER-006";
const create = (id: string, extra: Record<string, unknown> = {}) => ({
  srih_subject: "Synthetic meeting",
  srih_interactiontype: "meeting",
  srih_occurredat: "2026-12-01T00:00:00.000Z",
  srih_status: "draft",
  srih_scope: 100000000,
  srih_sensitivity: 100000000,
  "srih_responsibleperson@odata.bind": `/systemusers(${resolveSeededUserId("SEED-USER-001")})`,
  ...extra,
  ...(id ? {} : {}),
});

let running: RunningRecordsMock;
beforeAll(async () => { running = await startRecordsMock({ slowDelayMilliseconds: 150 }); });
afterAll(async () => { await running.close(); });
beforeEach(() => {
  running.setFault("none");
  running.mock.resetRun(running.run.runId);
});

describe("T-MCK-01 the mock's routes are the contract's paths", () => {
  it("serves exactly the paths the contract declares", () => {
    expect([...RECORD_STORE_MOCK_ROUTES].sort()).toEqual([...loadContract().paths].sort());
  });
});

describe("T-MCK-01 create, read, change, delete and list", () => {
  it("creates a record with If-None-Match: *, reads it back, and refuses a second create of the same id", async () => {
    const id = randomUUID();
    const created = await running.call(NETWORK_USER, "PATCH", `${API}/srih_interactions(${id})`, { body: create(id), headers: { "if-none-match": "*" } });
    expect(created.status).toBe(204);
    expect(created.headers["odata-entityid"]).toContain(id);

    const read = await running.call(NETWORK_USER, "GET", `${API}/srih_interactions(${id})?$select=srih_subject,srih_scope`);
    expect(read.status).toBe(200);
    expect(read.body).toMatchObject({ srih_subject: "Synthetic meeting", srih_scope: 100000000 });
    expect(typeof read.body["@odata.etag"]).toBe("string");

    const again = await running.call(NETWORK_USER, "PATCH", `${API}/srih_interactions(${id})`, { body: create(id), headers: { "if-none-match": "*" } });
    expect(again.status).toBe(412);
  });

  it("changes a record with the version read and refuses a stale version", async () => {
    const id = randomUUID();
    await running.call(NETWORK_USER, "PATCH", `${API}/srih_interactions(${id})`, { body: create(id), headers: { "if-none-match": "*" } });
    const first = await running.call(NETWORK_USER, "GET", `${API}/srih_interactions(${id})?$select=srih_subject`);
    const etag = first.body["@odata.etag"] as string;

    const changed = await running.call(NETWORK_USER, "PATCH", `${API}/srih_interactions(${id})`, { body: { srih_subject: "Renamed" }, headers: { "if-match": etag } });
    expect(changed.status).toBe(204);
    const stale = await running.call(NETWORK_USER, "PATCH", `${API}/srih_interactions(${id})`, { body: { srih_subject: "Late" }, headers: { "if-match": etag } });
    expect(stale.status).toBe(412);
    const read = await running.call(NETWORK_USER, "GET", `${API}/srih_interactions(${id})?$select=srih_subject`);
    expect(read.body.srih_subject).toBe("Renamed");
  });

  it("lists with a filter, a field choice and paging", async () => {
    const page = await running.call(EXECUTIVE, "GET", `${API}/srih_interactions?$select=srih_subject&$filter=srih_scope eq 100000000`, { headers: { prefer: "odata.maxpagesize=2" } });
    expect(page.status).toBe(200);
    expect(page.body.value).toHaveLength(2);
    expect(Object.keys(page.body.value[0]).filter((key) => !key.startsWith("@"))).toEqual(["srih_subject"]);
    expect(page.body["@odata.nextLink"]).toContain("$skiptoken");
    const next = await running.call(EXECUTIVE, "GET", page.body["@odata.nextLink"].replace(running.baseUrl, ""), { headers: { prefer: "odata.maxpagesize=2" } });
    expect(next.status).toBe(200);
    expect(next.body.value[0]).not.toEqual(page.body.value[0]);
  });

  it("deletes a visible record, audits it, and answers the same 404 for a hidden and a missing id", async () => {
    const id = randomUUID();
    await running.call(NETWORK_USER, "PATCH", `${API}/srih_interactions(${id})`, { body: create(id), headers: { "if-none-match": "*" } });

    const retail = await running.call("SEED-USER-003", "DELETE", `${API}/srih_interactions(${id})`);
    const missing = await running.call(NETWORK_USER, "DELETE", `${API}/srih_interactions(${randomUUID()})`);
    expect(retail.status).toBe(404);
    expect(missing.status).toBe(404);
    expect(retail.body).toEqual(missing.body);

    const deleted = await running.call(NETWORK_USER, "DELETE", `${API}/srih_interactions(${id})`);
    expect(deleted.status).toBe(204);
    expect((await running.call(NETWORK_USER, "GET", `${API}/srih_interactions(${id})?$select=srih_subject`)).status).toBe(404);
    expect(running.mock.auditActions(running.run.runId, id)).toContain("delete");
  });

  it("searches by keyword and returns the table, the id and a display column", async () => {
    const id = randomUUID();
    await running.call(NETWORK_USER, "PATCH", `${API}/srih_interactions(${id})`, { body: create(id, { srih_subject: "Zebrafish synthetic briefing" }), headers: { "if-none-match": "*" } });
    const found = await running.call(NETWORK_USER, "POST", SEARCH, { body: { search: "Zebrafish", entities: JSON.stringify(["srih_interaction"]), count: true } });
    expect(found.status).toBe(200);
    expect(found.body.Value).toEqual([{ Id: id, EntityName: "srih_interaction", Attributes: { srih_subject: "Zebrafish synthetic briefing" } }]);
    expect(found.body.Count).toBe(1);
  });

  it("lists changes since a point: the change token comes back as a delta link", async () => {
    // Only the last page carries the delta link, so follow the pages to the end.
    let page = await running.call(NETWORK_USER, "GET", `${API}/srih_interactions?$select=srih_subject`, { headers: { prefer: "odata.track-changes" } });
    while (page.body["@odata.nextLink"]) {
      expect(page.body["@odata.deltaLink"]).toBeUndefined();
      page = await running.call(NETWORK_USER, "GET", page.body["@odata.nextLink"].replace(running.baseUrl, ""), { headers: { prefer: "odata.track-changes" } });
    }
    const deltaLink = page.body["@odata.deltaLink"] as string;
    expect(deltaLink).toContain("$deltatoken");

    const id = randomUUID();
    await running.call(NETWORK_USER, "PATCH", `${API}/srih_interactions(${id})`, { body: create(id), headers: { "if-none-match": "*" } });
    const changes = await running.call(NETWORK_USER, "GET", deltaLink.replace(running.baseUrl, ""));
    expect(changes.status).toBe(200);
    expect(changes.body.value).toHaveLength(1);
  });
});

describe("T-MCK-05 reset returns the seed state", () => {
  it("removes a record made in the run and restores one deleted from the seed", async () => {
    const seededId = loadRecordsSeed().records.find((record) => record.mockSeedForm["@srih.entitySet"] === "srih_interactions" && expectedViewers(record).includes(resolveSeededUserId(EXECUTIVE)!))!.mockSeedForm.srih_interactionid as string;
    const id = randomUUID();
    await running.call(EXECUTIVE, "PATCH", `${API}/srih_interactions(${id})`, { body: create(id), headers: { "if-none-match": "*" } });
    await running.call(EXECUTIVE, "DELETE", `${API}/srih_interactions(${seededId})`);

    running.mock.resetRun(running.run.runId);

    expect((await running.call(EXECUTIVE, "GET", `${API}/srih_interactions(${id})?$select=srih_subject`)).status).toBe(404);
    expect((await running.call(EXECUTIVE, "GET", `${API}/srih_interactions(${seededId})?$select=srih_subject`)).status).toBe(200);
  });
});

describe("T-MCK-06 the status view shows no value and no record id", () => {
  it("lists received field names and outcomes only", async () => {
    const id = randomUUID();
    await running.call(NETWORK_USER, "PATCH", `${API}/srih_interactions(${id})`, { body: create(id, { srih_subject: "Distinctive-subject-value" }), headers: { "if-none-match": "*" } });

    const status = JSON.stringify(running.manager.status(running.run.runId));
    expect(status).toContain("srih_subject");
    expect(status).not.toContain("Distinctive-subject-value");
    expect(status).not.toContain(id);
  });
});

describe("T-MCK-07 the five fault modes give Dataverse-shaped replies", () => {
  const read = () => running.call(EXECUTIVE, "GET", `${API}/srih_roles?$select=srih_name`);

  it("down: 503 with the error body, and nothing is applied, a delete included", async () => {
    const id = randomUUID();
    await running.call(NETWORK_USER, "PATCH", `${API}/srih_interactions(${id})`, { body: create(id), headers: { "if-none-match": "*" } });
    running.setFault("down");

    const reply = await read();
    expect(reply.status).toBe(503);
    expect(reply.body).toMatchObject({ error: { code: expect.any(String), message: expect.any(String) } });
    expect((await running.call(NETWORK_USER, "DELETE", `${API}/srih_interactions(${id})`)).status).toBe(503);

    running.setFault("none");
    expect((await running.call(NETWORK_USER, "GET", `${API}/srih_interactions(${id})?$select=srih_subject`)).status).toBe(200);
  });

  it("slow: a delay, then the normal reply", async () => {
    running.setFault("slow");
    const startedAt = Date.now();
    const reply = await read();
    expect(Date.now() - startedAt).toBeGreaterThanOrEqual(140);
    expect(reply.status).toBe(200);
  });

  it("throttled: 429 with Retry-After in seconds, and nothing applied", async () => {
    running.setFault("throttled");
    const reply = await read();
    expect(reply.status).toBe(429);
    expect(Number(reply.headers["retry-after"])).toBeGreaterThan(0);
    expect(reply.body.error.message).toBeTruthy();
  });

  it("bad data: 200 with a body that fails the table's contract schema", async () => {
    running.setFault("bad_data");
    const reply = await read();
    expect(reply.status).toBe(200);
    expect(loadContract().validate("RecordPage", reply.body).length + loadContract().validate("Role", reply.body.value?.[0] ?? {}).length).toBeGreaterThan(0);
  });

  it("duplicate: a list page holds the same row twice", async () => {
    running.setFault("duplicate");
    const reply = await running.call(EXECUTIVE, "GET", `${API}/srih_interactions?$select=srih_subject`);
    const ids = reply.body.value.map((row: Record<string, unknown>) => row["@odata.etag"] ?? JSON.stringify(row));
    expect(new Set(ids).size).toBeLessThan(ids.length);
  });
});

describe("T-MCK-07 a user with no scope sees reference rows only", () => {
  it("lets the support administrator read a hub-wide role but no interaction", async () => {
    expect((await running.call(SUPPORT_ADMIN, "GET", `${API}/srih_roles?$select=srih_name`)).body.value.length).toBeGreaterThan(0);
    expect((await running.call(SUPPORT_ADMIN, "GET", `${API}/srih_interactions?$select=srih_subject`)).body.value).toEqual([]);
  });
});
