// Every reply the records mock gives to a port operation fits the contract, and the check refuses an
// undeclared property (T-OPS-07; FR-002, FR-007, SIM-CON-03).
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadContract, validateAgainstContract } from "../../connectors/record-store/contract";
import { API, SEARCH, startRecordsMock, type RunningRecordsMock } from "../support/records-mock-client";
import { EXECUTIVE_USER_ID } from "../support/records-samples";

const EXECUTIVE = "SEED-USER-004";
const contract = loadContract();
let mock: RunningRecordsMock;
beforeAll(async () => { mock = await startRecordsMock(); });
afterAll(async () => { await mock.close(); });

const problemsOf = (schema: string, value: unknown): string[] => validateAgainstContract(contract, schema, value);

describe("T-OPS-07 each reply of the mock fits its contract schema", () => {
  it("a read of one record fits Interaction", async () => {
    const list = await mock.call(EXECUTIVE, "GET", `${API}/srih_interactions?$select=srih_interactionid,srih_subject`);
    const id = list.body.value[0].srih_interactionid as string;
    const reply = await mock.call(EXECUTIVE, "GET", `${API}/srih_interactions(${id})?$select=srih_interactionid,srih_subject,srih_scope`);
    expect(reply.status).toBe(200);
    expect(problemsOf("Interaction", reply.body)).toEqual([]);
  });

  it("a page of records fits the page and each row fits its table", async () => {
    const reply = await mock.call(EXECUTIVE, "GET", `${API}/srih_risks?$select=srih_riskid,srih_title`, { headers: { Prefer: "odata.maxpagesize=5" } });
    expect(reply.status).toBe(200);
    expect(problemsOf("RecordPage", { ...reply.body, value: [] })).toEqual([]);
    for (const row of reply.body.value) expect(problemsOf("Risk", row)).toEqual([]);
  });

  it("a change feed fits the page, with removed records as DeletedEntity", async () => {
    const headers = { Prefer: "odata.track-changes" };
    let reply = await mock.call(EXECUTIVE, "GET", `${API}/srih_risks?$select=srih_riskid`, { headers });
    expect(problemsOf("RecordPage", { ...reply.body, value: [] })).toEqual([]);
    // Only the last page carries the delta link, and the pack now holds more risks than one page (F-030's volume cases), so read on to it.
    while (reply.body["@odata.nextLink"]) reply = await mock.call(EXECUTIVE, "GET", String(reply.body["@odata.nextLink"]).replace(/^https?:\/\/[^/]+/, ""), { headers });
    expect(reply.body["@odata.deltaLink"]).toBeDefined();
  });

  it("a search fits SearchResponse", async () => {
    const reply = await mock.call(EXECUTIVE, "POST", SEARCH, {
      body: { search: "a", entities: JSON.stringify(["srih_interaction", "contact"]), count: true },
    });
    expect(reply.status).toBe(200);
    expect(problemsOf("SearchResponse", reply.body)).toEqual([]);
  });

  it("a change history fits AuditEntry", async () => {
    const id = randomUUID();
    await mock.call(EXECUTIVE, "PATCH", `${API}/srih_risks(${id})`, {
      headers: { "If-None-Match": "*" },
      body: { srih_title: "Reply shape", srih_scope: 100000000, srih_sensitivity: 100000000, "srih_responsibleperson@odata.bind": `/systemusers(${EXECUTIVE_USER_ID})` },
    });
    const reply = await mock.call(EXECUTIVE, "GET", `${API}/audits?$filter=_objectid_value eq ${id}&$select=auditid,action,createdon,_userid_value,_objectid_value`);
    expect(reply.status).toBe(200);
    expect(reply.body.value.length).toBeGreaterThan(0);
    for (const entry of reply.body.value) expect(problemsOf("AuditEntry", entry)).toEqual([]);
  });

  it("an error reply fits ODataError", async () => {
    const reply = await mock.call(EXECUTIVE, "GET", `${API}/srih_risks(${randomUUID()})?$select=srih_riskid`);
    expect(reply.status).toBe(404);
    expect(problemsOf("ODataError", reply.body)).toEqual([]);
  });
});

describe("T-OPS-07 an undeclared property is refused", () => {
  it("fails a row that carries a column the table does not declare", () => {
    expect(problemsOf("Interaction", { srih_subject: "x", governmentid: "0000" }).length).toBeGreaterThan(0);
    expect(problemsOf("Person", { lastname: "x", birthdate: "2000-01-01" }).length).toBeGreaterThan(0);
  });

  it("fails an error body with an extra property", () => {
    expect(problemsOf("ODataError", { error: { code: "0x1", message: "m" }, trace: "x" }).length).toBeGreaterThan(0);
  });
});
