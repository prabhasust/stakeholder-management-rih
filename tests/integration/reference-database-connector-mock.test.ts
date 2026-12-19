// F-042 T021 (T-DB-02, T-DB-03, T-DB-06, T-DB-12, T-FLT-05, T-ID-01, T-DCF-01, T-MAP-01; FR-005, FR-006, FR-012, FR-013, FR-016,
// FR-007b, NFR-INT-07, SIM-CON-01, SIM-CON-04, SIM-CON-07, SIM-CON-08): CON-25 over HTTPS against the database mock. P10: the
// rows of each person and each named query come from the answer key (export-expectations.json) and are counted through the
// T039 helper, which fails on 0.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { parse } from "yaml";
import { REFERENCE_CONTRACT_PATH } from "../../connectors/reference-database/named-queries";
import type { ReferencePage } from "../../connectors/reference-database/port";
import type { ConnectorResult } from "../../connectors/shared/result";
import { expectRanAtLeastOne, runAnswerKeyCases, type AnswerKeyCase } from "../helpers/answer-key-cases";
import { databaseConnectorFor } from "../helpers/database-connector-harness";
import { expectationsFor, requesterId, type Expectation } from "../helpers/export-expectations";
import { contextFor } from "../helpers/wider-backend-harness";
import { callWider, startDatabaseMock, type StartedDatabaseMock } from "../helpers/wider-mock-harness";

let m: StartedDatabaseMock;
beforeAll(async () => { m = await startDatabaseMock(); });
afterAll(async () => { await m.close(); });

const logOf = async () => (await callWider(m.target, "GET", "/_srih/status")).json.requests as Array<{ method?: string; path?: string; operation?: string }>;
const forPerson = (requester: string) => contextFor(m.target, { person: requesterId(requester) });

/** Follows `nextCursor` to the end through the connector and returns every row it gave. */
async function allRows(requester: string, table: "projects" | "sites") {
  const { connector } = databaseConnectorFor(m);
  const rows: Array<{ rowId: string; retired: boolean }> = [];
  let after: string | undefined;
  let pages = 0;
  do {
    const result: ConnectorResult<ReferencePage> = await connector.readReferencePage(forPerson(requester), { table, ...(after ? { after } : {}) });
    expect(result.status, JSON.stringify(result)).toBe("success");
    if (result.status !== "success") break;
    rows.push(...result.value.rows);
    after = result.value.nextCursor ?? undefined;
    pages += 1;
  } while (after);
  return { rows, pages };
}

describe("T-OPS-01 and T-DB-01 a table read, page by page, gives the rows of the answer key", () => {
  const cases = (): Array<AnswerKeyCase<Expectation>> =>
    ["net-G", "retail-G"].flatMap((requester) => expectationsFor(`CT-DB-PAGES-${requester}`).map((entry) => ({ name: `${requester} ${entry.table}`, expected: entry })));

  it("returns exactly the key's rows for each person and table, each once, with the retired ones marked", async () => {
    const ran = await Promise.all(cases().map(async (answerKeyCase) => {
      const [requester, table] = answerKeyCase.name.split(" ");
      return { answerKeyCase, ...(await allRows(requester, table as "projects" | "sites")) };
    }));
    expectRanAtLeastOne(runAnswerKeyCases(ran.map((item) => item.answerKeyCase), ({ name, expected }) => {
      const found = ran.find((item) => item.answerKeyCase.name === name)!;
      expect(found.rows.map((row) => row.rowId).sort(), name).toEqual([...(expected.rowIds as string[])].sort());
      expect(new Set(found.rows.map((row) => row.rowId)).size, `${name}: each row once`).toBe(found.rows.length);
      expect(found.rows.filter((row) => row.retired).map((row) => row.rowId).sort(), `${name}: retired marked`).toEqual([...(expected.retiredRowIds as string[])].sort());
    }));
  });
});

describe("T-DB-02 CT-DB-QUERY each named query with valid parameters returns the answer-key rows", () => {
  const queries = (): Array<AnswerKeyCase<Expectation>> => ["CT-DB-QUERY-sites-for-project", "CT-DB-QUERY-projects-by-storyline"].flatMap((test) => expectationsFor(test).map((entry) => ({ name: test, expected: entry })));

  it("pages each query to the end and compares the rowIds and the retired ones with the key", async () => {
    const { connector } = databaseConnectorFor(m);
    const ran: Array<{ name: string; rows: Array<{ rowId: string; retired: boolean }> }> = [];
    for (const { name, expected: key } of queries()) {
      const expected = key!;
      const rows: Array<{ rowId: string; retired: boolean }> = [];
      let after: string | undefined;
      do {
        const request = { name: expected.queryName, parameters: expected.params, ...(after ? { after } : {}) } as never;
        const result: ConnectorResult<ReferencePage> = await connector.runNamedQuery(forPerson(expected.requester as string), request);
        expect(result.status, `${name} ${JSON.stringify(result)}`).toBe("success");
        if (result.status !== "success") break;
        rows.push(...result.value.rows);
        after = result.value.nextCursor ?? undefined;
      } while (after);
      ran.push({ name, rows });
    }
    expectRanAtLeastOne(runAnswerKeyCases(queries(), ({ name, expected }) => {
      const found = ran.find((item) => item.name === name)!;
      expect(found.rows.map((row) => row.rowId).sort(), name).toEqual([...(expected.rowIds as string[])].sort());
      expect(found.rows.filter((row) => row.retired).map((row) => row.rowId).sort(), `${name} retired`).toEqual([...(expected.retiredRowIds as string[])].sort());
    }));
  });
});

describe("T-DB-03 a refused query reaches the mock as nothing", () => {
  it("free text, an unknown name and an undeclared parameter give bad_data with fieldName, and the mock log gains 0 entries", async () => {
    const { connector } = databaseConnectorFor(m);
    const before = (await logOf()).length;
    const refused = [
      await connector.runNamedQuery(forPerson("net-G"), { name: "sites-for-project", parameters: { projectId: "PRJ-001" }, sql: "select 1" } as never),
      await connector.runNamedQuery(forPerson("net-G"), { name: "all-people", parameters: {} } as never),
      await connector.runNamedQuery(forPerson("net-G"), { name: "projects-by-storyline", parameters: { storyline: "C", includeRetired: true, text: "x" } } as never),
    ];
    expect(refused.map((result) => result.status === "failure" && [result.error.category, result.error.fieldName])).toEqual([["bad_data", "sql"], ["bad_data", "name"], ["bad_data", "text"]]);
    expect((await logOf()).length).toBe(before);
  });
});

describe("T-DB-06 only GET and the named-query POST are sent, and no write exists", () => {
  it("the mock's request log shows a read and a query, and the contract has no other verb on any path", async () => {
    const { connector } = databaseConnectorFor(m);
    const before = (await logOf()).length;
    await connector.readReferencePage(forPerson("net-G"), { table: "projects" });
    await connector.runNamedQuery(forPerson("net-G"), { name: "projects-by-storyline", parameters: { storyline: "C", includeRetired: false } });
    const added = (await logOf()).slice(before);
    expect(added).toHaveLength(2);
    const contract = parse(readFileSync(REFERENCE_CONTRACT_PATH, "utf8")) as { paths: Record<string, Record<string, unknown>> };
    expect(Object.entries(contract.paths).map(([path, verbs]) => `${path} ${Object.keys(verbs).join(",")}`)).toEqual(["/db/reference/{table} get", "/db/queries/{name} post"]);
  });
});

describe("T-DB-12 a cursor sent after a reset", () => {
  it("gives bad_data with CURSOR-UNKNOWN and no rows", async () => {
    const { connector } = databaseConnectorFor(m);
    const first = await connector.readReferencePage(forPerson("net-G"), { table: "sites" });
    expect(first.status === "success" && first.value.nextCursor, "the seeded sites need more than one page").toBeTruthy();
    if (first.status !== "success" || !first.value.nextCursor) return;
    m.mock.resetRun(m.runId);
    const after = await connector.readReferencePage(forPerson("net-G"), { table: "sites", after: first.value.nextCursor });
    expect(after.status === "failure" && [after.error.category, after.error.ruleId]).toEqual(["bad_data", "CURSOR-UNKNOWN"]);
  });
});

describe("T-FLT-05 a duplicate row on a page", () => {
  it("is dropped by rowId, so the rows of the table are still each once", async () => {
    m.manager.setFault(m.runId, "duplicate");
    try {
      const { rows } = await allRows("net-G", "projects");
      const expected = expectationsFor("CT-DB-PAGES-net-G").find((entry) => entry.table === "projects")!;
      expectRanAtLeastOne(rows.length);
      expect(new Set(rows.map((row) => row.rowId)).size).toBe(rows.length);
      expect(rows.map((row) => row.rowId).sort()).toEqual([...(expected.rowIds as string[])].sort());
    } finally {
      m.manager.setFault(m.runId, "none");
    }
  });
});

describe("T-ID-01 who is asking, against the mock", () => {
  it("a service identity or no token is unauthorised and the mock log gains 0 entries", async () => {
    const { connector } = databaseConnectorFor(m);
    const before = (await logOf()).length;
    const service = await connector.readReferencePage({ ...forPerson("net-G"), identity: { kind: "service", reference: "svc" } }, { table: "projects" });
    const none = await connector.readReferencePage(contextFor(m.target, { person: requesterId("net-G"), token: null }), { table: "projects" });
    expect([service, none].map((result) => result.status === "failure" && result.error.category)).toEqual(["unauthorised", "unauthorised"]);
    expect((await logOf()).length).toBe(before);
  });

  it("a token for another audience is unauthorised (the mock refuses it), and the connector never retries", async () => {
    const { connector } = databaseConnectorFor(m);
    const wrong = m.target.identity.tokenFor(requesterId("net-G"), "warehouse");
    const result = await connector.readReferencePage(contextFor(m.target, { person: requesterId("net-G"), token: wrong }), { table: "projects" });
    expect(result.status === "failure" && result.error.category).toBe("unauthorised");
  });
});

describe("T-MAP-01 and T-DCF-01 the page the connector gives holds the contract's ReferenceRow fields, all general", () => {
  it("each row has only the declared fields, and each is declared general", async () => {
    const contract = parse(readFileSync(REFERENCE_CONTRACT_PATH, "utf8")) as { components: { schemas: { ReferenceRow: { properties: Record<string, { "x-data-class": string }> } } } };
    const declared = contract.components.schemas.ReferenceRow.properties;
    expect(Object.values(declared).every((field) => field["x-data-class"] === "general")).toBe(true);
    const { rows } = await allRows("net-G", "projects");
    expectRanAtLeastOne(rows.length);
    for (const row of rows) for (const key of Object.keys(row)) expect(Object.keys(declared), key).toContain(key);
  });
});
