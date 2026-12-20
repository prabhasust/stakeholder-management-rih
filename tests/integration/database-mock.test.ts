// F-042 T013 (FR-006, FR-007, FR-023 to FR-025, SIM-MCK-04 to SIM-MCK-07, SIM-MCK-10, SIM-MCK-16, SIM-MCK-17, SYN-SEED-04,
// SYN-TIM-01, FS-ACC-03, FS-ACC-04): the database mock on its own. T-MCK-01 to T-MCK-06, T-CTR-01, DB-01 to DB-03, T-SEED-03.
// P10: every check that counts seeded rows takes its expected rows from the `CT-DB-PAGES-<requester>` entries of the answer
// key (never from the mock's own rule), counts the cases it ran through the T039 helper, and fails when the count is zero.
// T-ID-02 is in tests/security/database-mock-security.test.ts.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { parse } from "yaml";
import { expectRanAtLeastOne, runAnswerKeyCases, type AnswerKeyCase } from "../helpers/answer-key-cases";
import { expectationsFor, requesterId, type Expectation } from "../helpers/export-expectations";
import { callWider, startDatabaseMock, type StartedDatabaseMock, type WiderReply } from "../helpers/wider-mock-harness";

const CONTRACT = "specs/042-data-warehouse-database-and/contracts/reference-database.openapi.yaml";
// The independent reading of the contract, with undeclared properties refused (T-CTR-01).
const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);
ajv.addSchema(parse(readFileSync(CONTRACT, "utf8")) as Record<string, unknown>, "api");
const accepts = (schema: string, value: unknown): boolean => (ajv.getSchema(`api#/components/schemas/${schema}`) as (v: unknown) => boolean)(value);

let m: StartedDatabaseMock;
beforeAll(async () => { m = await startDatabaseMock({ slowDelayMilliseconds: 50 }); });
afterAll(async () => { await m.close(); });

interface Row { rowId: string; retired: boolean; table: string; [field: string]: unknown }
const read = (person: string, table: string, after?: string): Promise<WiderReply> =>
  callWider(m.target, "GET", `/db/reference/${table}${after ? `?after=${after}` : ""}`, { person: requesterId(person) });
const runQuery = (person: string, name: string, body: unknown): Promise<WiderReply> =>
  callWider(m.target, "POST", `/db/queries/${name}`, { person: requesterId(person), body });

/** Follows `nextCursor` to the end and returns every row, page by page. */
async function allPages(person: string, table: string): Promise<{ rows: Row[]; pages: WiderReply[] }> {
  const pages: WiderReply[] = [];
  let after: string | undefined;
  do {
    const page = await read(person, table, after);
    pages.push(page);
    expect(page.status).toBe(200);
    after = page.json.nextCursor ?? undefined;
  } while (after);
  return { rows: pages.flatMap((page) => page.json.rows as Row[]), pages };
}

const pageCases = (): Array<AnswerKeyCase<Expectation>> =>
  ["net-G", "retail-G"].flatMap((requester) => expectationsFor(`CT-DB-PAGES-${requester}`).map((entry) => ({ name: `${requester} ${entry.table}`, expected: entry })));

describe("DB-01 the rows each person gets equal the answer key's entry for that person", () => {
  it("returns, page by page to nextCursor: null, exactly the rows of the key, each once, retired rows marked", async () => {
    const ran = await Promise.all(pageCases().map(async (answerKeyCase) => {
      const [requester, table] = answerKeyCase.name.split(" ");
      const { rows, pages } = await allPages(requester, table);
      return { answerKeyCase, rows, pages };
    }));
    expectRanAtLeastOne(runAnswerKeyCases(ran.map((item) => item.answerKeyCase), ({ name, expected }) => {
      const found = ran.find((item) => item.answerKeyCase.name === name)!;
      expect(found.rows.map((row) => row.rowId).sort(), name).toEqual([...(expected.rowIds as string[])].sort());
      expect(new Set(found.rows.map((row) => row.rowId)).size, `${name}: each row once`).toBe(found.rows.length);
      expect(found.rows.filter((row) => row.retired).map((row) => row.rowId).sort(), `${name}: retired rows are marked, not dropped`).toEqual([...(expected.retiredRowIds as string[])].sort());
      expect(found.pages.at(-1)?.json.nextCursor, name).toBeNull();
      for (const page of found.pages) expect(page.json.rows.length).toBeLessThanOrEqual(50);
    }));
  });

  it("gives a Retail-facing person no Network-only row and a General person no Sensitive row", async () => {
    const retail = (await allPages("retail-G", "projects")).rows;
    const retailKey = expectationsFor("CT-DB-PAGES-retail-G").find((entry) => entry.table === "projects")!;
    expect(retail.length).toBe((retailKey.rowIds as string[]).length);
    expectRanAtLeastOne(retail.length);
    for (const row of retail) expect(row.scope, `${row.rowId} must be Retail-facing for retail-G`).toBe("retail-facing");
    const network = (await allPages("net-G", "sites")).rows;
    expectRanAtLeastOne(network.length);
    for (const row of network) expect(row.sensitivity, row.rowId).toBe("general");
  });

  it("accessFilterOff lets every row through, and is refused outside simulated mode", async () => {
    m.mock.setRunSettings(m.runId, { accessFilterOff: true });
    const { rows } = await allPages("retail-G", "projects");
    expect(rows).toHaveLength(60);
    m.mock.setRunSettings(m.runId, { accessFilterOff: false });
    const other = await startDatabaseMock({ mode: "sandbox" });
    try {
      expect(() => other.mock.setRunSettings(other.runId, { accessFilterOff: true })).toThrow(/outside simulated mode/);
    } finally {
      await other.close();
    }
  });
});

describe("named queries (DB-02) return the answer key's rows", () => {
  const cases = () => ["sites-for-project", "projects-by-storyline"].flatMap((name) => expectationsFor(`CT-DB-QUERY-${name}`)).map((entry) => ({ name: entry.queryName as string, expected: entry }));
  it("each named query with its valid parameters returns the rows of the key, retired rows marked", async () => {
    const results = await Promise.all(cases().map(async ({ expected }) => {
      const rows: Row[] = [];
      let after: string | undefined;
      do {
        const reply = await runQuery(expected.requester as string, expected.queryName as string, { queryName: expected.queryName, ...expected.params, ...(after ? { after } : {}) });
        expect(reply.status, expected.queryName).toBe(200);
        rows.push(...reply.json.rows);
        after = reply.json.nextCursor ?? undefined;
      } while (after);
      return { name: expected.queryName as string, rows };
    }));
    expectRanAtLeastOne(runAnswerKeyCases(cases(), ({ name, expected }) => {
      const found = results.find((result) => result.name === name)!;
      expect(found.rows.map((row) => row.rowId).sort(), name).toEqual([...(expected.rowIds as string[])].sort());
      expect(found.rows.filter((row) => row.retired).map((row) => row.rowId).sort(), name).toEqual([...(expected.retiredRowIds as string[])].sort());
    }));
  });
});

describe("DB-02 free text, an unknown name and an undeclared parameter are 400 at the mock", () => {
  it.each([
    ["free text sql", "sites-for-project", { queryName: "sites-for-project", projectId: "PRJ-001", sql: "select 1" }, "free_text_refused"],
    ["an undeclared parameter", "projects-by-storyline", { queryName: "projects-by-storyline", storyline: "C", includeRetired: false, limit: 5 }, "free_text_refused"],
    ["an unknown name", "drop-everything", { queryName: "drop-everything" }, "unknown_query"],
    ["a wrong kind", "projects-by-storyline", { queryName: "projects-by-storyline", storyline: "C", includeRetired: "yes" }, "bad_request"],
  ])("%s", async (_label, name, body, type) => {
    const reply = await runQuery("net-G", name, body);
    expect(reply.status).toBe(400);
    expect(reply.json.type).toBe(`urn:srih:mock:database:${type}`);
    expect(accepts("Problem", reply.json)).toBe(true);
  });
  it("an undeclared query parameter on the table read, and an unknown table, are 400", async () => {
    expect((await callWider(m.target, "GET", "/db/reference/projects?limit=5", { person: requesterId("net-G") })).status).toBe(400);
    expect((await read("net-G", "organisations")).status).toBe(400);
  });
});

describe("DB-03 cursors are per run", () => {
  it("a cursor made up, from another run, or from before a reset is 400 cursor_unknown", async () => {
    const first = await read("net-G", "sites");
    const cursor = first.json.nextCursor as string;
    expect((await read("net-G", "sites", cursor)).status).toBe(200);
    expect((await read("net-G", "sites", "cur-not-issued")).json.type).toBe("urn:srih:mock:database:cursor_unknown");

    const other = await startDatabaseMock();
    try {
      const reply = await callWider(other.target, "GET", `/db/reference/sites?after=${cursor}`, { person: requesterId("net-G") });
      expect(reply.status).toBe(400);
      expect(reply.json.type).toBe("urn:srih:mock:database:cursor_unknown");
    } finally {
      await other.close();
    }

    m.mock.resetRun(m.runId);
    const afterReset = await read("net-G", "sites", cursor);
    expect(afterReset.status).toBe(400);
    expect(afterReset.json.type).toBe("urn:srih:mock:database:cursor_unknown");
  });
  it("a cursor of one person does not page another person's list", async () => {
    const cursor = (await read("net-G", "sites")).json.nextCursor as string;
    expect((await read("net-G2", "sites", cursor)).status).toBe(400);
  });
});

describe("T-MCK-02 each of the five fault modes", () => {
  const withMode = async (mode: Parameters<typeof m.manager.setFault>[1], run: () => Promise<void>) => {
    m.manager.setFault(m.runId, mode);
    try { await run(); } finally { m.manager.setFault(m.runId, "none"); }
  };
  it("down: 503", () => withMode("down", async () => { expect((await read("net-G", "projects")).status).toBe(503); }));
  it("throttled: 429 with Retry-After 30", () => withMode("throttled", async () => {
    const reply = await read("net-G", "projects");
    expect(reply.status).toBe(429);
    expect(reply.headers["retry-after"]).toBe("30");
  }));
  it("slow: waits, then gives the normal reply", () => withMode("slow", async () => {
    const started = Date.now();
    expect((await read("net-G", "projects")).status).toBe(200);
    expect(Date.now() - started).toBeGreaterThanOrEqual(45);
  }));
  it("bad_data: 502 with a body that is not JSON", () => withMode("bad_data", async () => {
    const reply = await read("net-G", "projects");
    expect(reply.status).toBe(502);
    expect(reply.json).toBeUndefined();
  }));
  it("duplicate: one row is repeated on the page, and the union of the pages is still the key's rows", () => withMode("duplicate", async () => {
    const key = expectationsFor("CT-DB-PAGES-net-G").find((entry) => entry.table === "sites")!;
    const { rows, pages } = await allPages("net-G", "sites");
    const first = pages[0].json.rows as Row[];
    expect(first.length).toBe(50);
    expect(first[48].rowId).toBe(first[49].rowId);
    expect(new Set(rows.map((row) => row.rowId))).toEqual(new Set(key.rowIds));
    expect(rows.length).toBe((key.rowIds as string[]).length + pages.length);
  }));
});

describe("T-CTR-01, T-MCK-01, T-MCK-04 and T-MCK-06", () => {
  it("a page validates as ReferencePage, and every row as ReferenceRow", async () => {
    const page = await read("net-G", "projects");
    expect(accepts("ReferencePage", page.json)).toBe(true);
    expectRanAtLeastOne(page.json.rows.length);
  });
  it("serves exactly two vendor routes, and any other address is 404", async () => {
    expect(m.mock.routeNames()).toHaveLength(2);
    for (const [method, path] of [["GET", "/db/other"], ["DELETE", "/db/reference/projects"], ["PUT", "/db/queries/sites-for-project"], ["GET", "/_srih/other"]]) {
      expect((await callWider(m.target, method, path, { person: requesterId("net-G") })).status, `${method} ${path}`).toBe(404);
    }
  });
  it("offers no write operation", () => {
    expect(m.mock.routeNames().every((route) => route.startsWith("GET") || route.startsWith("POST ^\\/db\\/queries"))).toBe(true);
  });
  it("the status page is marked SIMULATED DATA, and the description states version, A7, the copied interface, rules and what is left out", async () => {
    const status = await callWider(m.target, "GET", "/_srih/status");
    expect(status.json.marker).toBe("SIMULATED DATA");
    expect(status.headers["x-simulated-data"]).toBe("SIMULATED DATA");
    const { json } = await callWider(m.target, "GET", "/_srih/description");
    expect(json.mockVersion).toBe("database-mock 1.0.0");
    expect(json.standsFor).toMatch(/A7/);
    expect(json.copies).toMatch(/5\.11/);
    expect(json.rules.map((rule: { ruleId: string }) => rule.ruleId)).toEqual(["WM-01", "DB-01", "DB-02", "DB-03"]);
    expect(json.leftOut.length).toBeGreaterThanOrEqual(4);
  });
  it("logs the names a request carries, never a row", async () => {
    await runQuery("net-G", "sites-for-project", { queryName: "sites-for-project", projectId: "PRJ-001" });
    const entry = (await callWider(m.target, "GET", "/_srih/status")).json.requests.at(-1);
    expect(entry.fields.map((field: { name: string }) => field.name)).toEqual(["queryName", "projectId"]);
    expect(JSON.stringify(entry)).not.toContain("Alderby");
  });
});

describe("T-MCK-03 a reset empties the request log and restores the seed", () => {
  it("restores the defaults and keeps the rows", async () => {
    m.mock.setRunSettings(m.runId, { accessFilterOff: true });
    expect(m.mock.resetRun(m.runId)).toBe(true);
    const status = (await callWider(m.target, "GET", "/_srih/status")).json;
    expect(status.requests).toEqual([]);
    expect(status.settings.accessFilterOff).toBe(false);
    expect(status.rowCounts).toEqual({ projects: 60, sites: 241 });
  });
});

describe("T-SEED-03 a seed of another pack version is refused at start", () => {
  it("throws, naming the versions", async () => {
    const folder = mkdtempSync(join(tmpdir(), "f042-seed-"));
    const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-025.json", "utf8")) as { packVersion: string };
    writeFileSync(join(folder, "sys-025.json"), JSON.stringify({ ...seed, packVersion: "0.0.1" }));
    await expect(startDatabaseMock({ seedsFolder: folder })).rejects.toThrow(/pack version/);
  });
});
