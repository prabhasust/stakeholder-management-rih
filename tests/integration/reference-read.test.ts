// F-042 T023 (T-DB-01, T-DB-02, T-DB-03, T-DB-05, T-DB-09, T-DB-10, T-DB-11, T-DB-13, T-CTR-01; FR-005 to FR-008, FR-007a, FR-012, FR-022,
// FR-030, NFR-RF-01, NFR-RF-04, NFR-SEC-L01, NFR-INT-13, FS-ACC-03, FS-ACC-04, SIM-DAT-06): the reference-data routes through the
// started system, as a person, over the database mock. P10: the rows each person must get come from the answer key
// (`CT-DB-PAGES-<requester>`, `CT-DB-QUERY-<name>`), each test counts its cases through the T039 helper and fails on 0. The seed's
// scope and sensitivity are read here only to show a test is not vacuous (that the rows a person must not get exist).
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { expectRanAtLeastOne, runAnswerKeyCases, type AnswerKeyCase } from "../helpers/answer-key-cases";
import { expectationsFor, requesterId, type Expectation } from "../helpers/export-expectations";
import { readAllPages, referenceBffContract, referenceCalls, startReferenceSystem, tokenOfRequester, type ReferenceAnswerOut, type ReferenceSystem } from "../helpers/reference-data-system";
import { seedRecordsOf } from "../helpers/wider-mock-harness";
import { sendRequest } from "../helpers/identity-mock-harness";

vi.setConfig({ testTimeout: 120_000 });

let ref: ReferenceSystem;
beforeAll(async () => { ref = await startReferenceSystem(); }, 240_000);
afterAll(async () => { await ref?.stop(); }, 60_000);
beforeEach(() => {
  ref.system.wider.database.mock.resetRun(ref.system.wider.database.runId);
  ref.system.records.reset();
  ref.system.records.setAccessLogWritable(true);
  ref.captured.logs.length = 0;
  ref.captured.diagnostics.length = 0;
  ref.captured.events.length = 0;
});

const seed = seedRecordsOf("sys-025");
const seedRow = (rowId: string) => seed.find((item) => item.realInterfaceForm.rowId === rowId)!.realInterfaceForm;
const contractProblems = (schema: "ReferenceAnswer" | "Problem", body: unknown) => referenceBffContract.validateDetailed(schema, body);
const rowsOf = (answers: ReferenceAnswerOut[]) => answers.flatMap((answer) => answer.rows ?? []);
const mockRequests = () => ref.system.wider.database.requests();

const pageCases = (): Array<AnswerKeyCase<Expectation>> =>
  ["net-G", "retail-G"].flatMap((requester) => expectationsFor(`CT-DB-PAGES-${requester}`).map((entry) => ({ name: `${requester} ${entry.table}`, expected: entry })));

describe("T-DB-01 CT-DB-PAGES the pages of a table, followed to nextCursor: null, equal the answer key for that person", () => {
  it("gives each person exactly the key's rows, each once, retired ones marked, in answers the contract accepts", async () => {
    const ran = await Promise.all(pageCases().map(async (answerKeyCase) => {
      const [requester, table] = answerKeyCase.name.split(" ");
      return { answerKeyCase, answers: await readAllPages(ref.system, requester, table as "projects" | "sites") };
    }));
    expectRanAtLeastOne(runAnswerKeyCases(ran.map((item) => item.answerKeyCase), ({ name, expected }) => {
      const answers = ran.find((item) => item.answerKeyCase.name === name)!.answers;
      const rows = rowsOf(answers);
      expect(rows.map((row) => row.rowId).sort(), name).toEqual([...(expected.rowIds as string[])].sort());
      expect(new Set(rows.map((row) => row.rowId)).size, `${name}: each row once`).toBe(rows.length);
      expect(rows.filter((row) => row.retired).map((row) => row.rowId).sort(), `${name}: retired marked`).toEqual([...(expected.retiredRowIds as string[])].sort());
      expect(answers.every((answer) => answer.status === "available"), name).toBe(true);
      expect(answers.at(-1)?.nextCursor, name).toBeNull();
      for (const answer of answers) {
        expect(contractProblems("ReferenceAnswer", answer), name).toEqual([]);
        expect((answer.rows ?? []).length, name).toBeLessThanOrEqual(50);
      }
    }));
  });

  it("returns neither scope nor sensitivity, which the backend uses and does not show", async () => {
    const rows = rowsOf(await readAllPages(ref.system, "net-G", "projects"));
    expectRanAtLeastOne(rows.length);
    for (const row of rows) expect(Object.keys(row)).not.toEqual(expect.arrayContaining(["scope"]));
    expect(JSON.stringify(rows)).not.toMatch(/"sensitivity"/);
  });
});

describe("T-DB-02 and T-DB-03 named queries through the hub", () => {
  it("each query with valid parameters returns the key's rows (CT-DB-QUERY)", async () => {
    const token = await tokenOfRequester(ref.system, "net-G");
    const { query } = referenceCalls(ref.system);
    const cases = ["CT-DB-QUERY-sites-for-project", "CT-DB-QUERY-projects-by-storyline"].flatMap((test) => expectationsFor(test).map((entry) => ({ name: test, expected: entry })));
    const found = new Map<string, string[]>();
    for (const { name, expected } of cases) {
      const ids: string[] = [];
      let after: string | undefined;
      do {
        const reply = await query(token, expected.queryName as string, { ...(expected.params ?? {}), ...(after ? { after } : {}) });
        expect(reply.status, `${name} ${reply.text}`).toBe(200);
        const answer = reply.json() as ReferenceAnswerOut;
        expect(contractProblems("ReferenceAnswer", answer), name).toEqual([]);
        ids.push(...(answer.rows ?? []).map((row) => row.rowId));
        after = typeof answer.nextCursor === "string" ? answer.nextCursor : undefined;
      } while (after);
      found.set(name, ids);
    }
    expectRanAtLeastOne(runAnswerKeyCases(cases, ({ name, expected }) => {
      expect([...(found.get(name) ?? [])].sort(), name).toEqual([...(expected.rowIds as string[])].sort());
    }));
  });

  it("free text, an unknown name and an undeclared parameter are 400 naming the field, and the mock log gains nothing", async () => {
    const token = await tokenOfRequester(ref.system, "net-G");
    const { query, call } = referenceCalls(ref.system);
    const before = (await mockRequests()).length;
    const replies = [
      { reply: await query(token, "sites-for-project", { projectId: "PRJ-001", sql: "select 1" }), field: "sql" },
      { reply: await query(token, "all-people", { projectId: "PRJ-001" }), field: "name" },
      { reply: await query(token, "projects-by-storyline", { storyline: "C", includeRetired: true, text: "x" }), field: "text" },
      { reply: await call("/api/v1/reference-data/people", token), field: "table" },
    ];
    expectRanAtLeastOne(replies.length);
    for (const { reply, field } of replies) {
      expect(reply.status, field).toBe(400);
      expect(reply.json().field, field).toBe(field);
      expect(contractProblems("Problem", reply.json()), field).toEqual([]);
    }
    expect((await mockRequests()).length).toBe(before);
  });
});

describe("T-DB-05 no row is kept: none in a log, a diagnostic or an event, and a second read reaches the mock again", () => {
  it("shows no seeded name or locality anywhere the hub writes, and the mock sees both reads", async () => {
    const token = await tokenOfRequester(ref.system, "net-G");
    const { page } = referenceCalls(ref.system);
    const before = (await mockRequests()).length;
    const first = await page(token, "projects");
    const second = await page(token, "projects");
    expect([first.status, second.status]).toEqual([200, 200]);
    expect((await mockRequests()).length - before).toBe(2);

    const written = JSON.stringify([ref.captured.logs, ref.captured.diagnostics, ref.captured.events, ref.system.records.accessLogRows()]);
    const values = seed.flatMap((item) => [item.realInterfaceForm.name as string, item.realInterfaceForm.locality as string]);
    expectRanAtLeastOne(values.length);
    for (const value of values) expect(written.includes(value), `a seeded value is in a log: ${value}`).toBe(false);
  });
});

describe("T-DB-09 and T-DB-10 what each person's scope and level allow", () => {
  const rowsAs = async (requester: string) => (await Promise.all((["projects", "sites"] as const).map((table) => readAllPages(ref.system, requester, table)))).flatMap(rowsOf);

  it("gives retail-G no Network-only row, and net-G and net-G2 the Network rows they are cleared for", async () => {
    expectRanAtLeastOne(seed.filter((item) => item.realInterfaceForm.scope === "network").length);
    for (const row of await rowsAs("retail-G")) expect(seedRow(row.rowId).scope, `${row.rowId} for retail-G`).toBe("retail-facing");
    for (const requester of ["net-G", "net-G2"]) {
      const rows = await rowsAs(requester);
      expect(rows.filter((row) => seedRow(row.rowId).scope === "network").length, `${requester} gets Network rows`).toBeGreaterThan(0);
    }
  });

  it("gives retail-G no Sensitive row, though the pack holds some in its own scope", async () => {
    expectRanAtLeastOne(seed.filter((item) => item.realInterfaceForm.scope === "retail-facing" && item.realInterfaceForm.sensitivity === "sensitive").length);
    for (const row of await rowsAs("retail-G")) expect(seedRow(row.rowId).sensitivity, `${row.rowId} for retail-G`).toBe("general");
  });
});

describe("T-DB-11 the hub's own filter holds when the mock's filter is off", () => {
  it("still gives retail-G no Network-only and no Sensitive row, though the mock sends them", async () => {
    const mock = ref.system.wider.database;
    mock.mock.setRunSettings(mock.runId, { accessFilterOff: true });
    try {
      // Shown to be meaningful: with the filter off, the mock itself gives this person more than the key allows.
      const direct = await sendRequest(ref.system.certificate, `${mock.url}/db/reference/projects`, {
        method: "GET", headers: { authorization: `Bearer ${mock.tokenFor(requesterId("retail-G"))}`, "x-srih-mock-run": mock.runCredential, "x-ms-client-request-id": randomUUID() },
      });
      const allowed = (expectationsFor("CT-DB-PAGES-retail-G").find((entry) => entry.table === "projects")!.rowIds as string[]);
      expect((direct.json().rows as Array<{ rowId: string }>).some((row) => !allowed.includes(row.rowId))).toBe(true);

      const cases = (["projects", "sites"] as const).map((table) => ({ name: `retail-G ${table}`, expected: expectationsFor("CT-DB-PAGES-retail-G").find((entry) => entry.table === table)! }));
      const ran = await Promise.all(cases.map(async ({ name, expected }) => ({ name, expected, rows: rowsOf(await readAllPages(ref.system, "retail-G", name.split(" ")[1] as "projects" | "sites")) })));
      expectRanAtLeastOne(runAnswerKeyCases(cases, ({ name, expected }) => {
        const rows = ran.find((item) => item.name === name)!.rows;
        expect(rows.map((row) => row.rowId).sort(), name).toEqual([...(expected.rowIds as string[])].sort());
        for (const row of rows) { expect(seedRow(row.rowId).scope).toBe("retail-facing"); expect(seedRow(row.rowId).sensitivity).toBe("general"); }
      }));
    } finally {
      mock.mock.setRunSettings(mock.runId, { accessFilterOff: false });
    }
  });
});

describe("T-DB-13 ring-fenced rows are logged before the reply", () => {
  const entriesOf = (requestId: string) => ref.system.records.accessLogRows().filter((row) => row.srih_requestid === requestId);

  it("writes one read entry for a page with ring-fenced rows, naming the table and the count and no record id", async () => {
    const token = await tokenOfRequester(ref.system, "retail-G");
    const requestId = randomUUID();
    const reply = await referenceCalls(ref.system).page(token, "projects", undefined, requestId);
    expect(reply.status).toBe(200);
    const answer = reply.json() as ReferenceAnswerOut;
    const fenced = (answer.rows ?? []).filter((row) => seedRow(row.rowId).scope === "retail-facing");
    expectRanAtLeastOne(fenced.length);
    const entries = entriesOf(requestId);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ srih_action: "read", srih_outcome: "allowed", srih_recordtable: "reference_projects", srih_recordcount: fenced.length });
  });

  it("answers 503 log_unavailable with no row when the entry cannot be written", async () => {
    ref.system.records.setAccessLogWritable(false);
    const token = await tokenOfRequester(ref.system, "retail-G");
    const reply = await referenceCalls(ref.system).page(token, "projects", undefined, randomUUID());
    expect(reply.status).toBe(503);
    expect(reply.json().type).toBe("urn:srih:problem:log_unavailable");
    expect(contractProblems("Problem", reply.json())).toEqual([]);
    expect(reply.text).not.toMatch(/PRJ-\d{3}/);
  });
});

describe("a cursor the database no longer knows", () => {
  it("is answered incomplete with the reason cursor_unknown and no row, never a partial list as complete", async () => {
    const token = await tokenOfRequester(ref.system, "net-G");
    const { page } = referenceCalls(ref.system);
    const first = (await page(token, "sites")).json() as ReferenceAnswerOut;
    expect(typeof first.nextCursor, "the seeded sites need more than one page").toBe("string");
    ref.system.wider.database.mock.resetRun(ref.system.wider.database.runId);
    const after = (await page(token, "sites", first.nextCursor as string)).json() as ReferenceAnswerOut;
    expect(after.status).toBe("incomplete");
    expect(after.reason?.code).toBe("cursor_unknown");
    expect(after.rows).toBeUndefined();
    expect(contractProblems("ReferenceAnswer", after)).toEqual([]);
  });
});
