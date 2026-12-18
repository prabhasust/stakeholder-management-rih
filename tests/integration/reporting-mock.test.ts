// F-042 T015 (FR-009, FR-011, FR-023 to FR-025, SIM-MCK-01, SIM-MCK-04 to SIM-MCK-07, SIM-MCK-10, SIM-MCK-14, SIM-MCK-16,
// SIM-MCK-17, SIM-PRN-12, NFR-INT-10): the reporting mock on its own. T-MCK-01 to T-MCK-06, T-CTR-01, WM-06, the WM-03 and WM-04
// flags and T-SEED-03. P10: the flags take their expected rows from the answer key, counted through the T039 helper, and fail
// on 0. T-ID-02 is in tests/security/reporting-mock-security.test.ts.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { parse } from "yaml";
import { expectRanAtLeastOne, runAnswerKeyCases, type AnswerKeyCase } from "../helpers/answer-key-cases";
import { callWider, seedRecordsOf, someSeededPerson, startReportingMock, type StartedReportingMock } from "../helpers/wider-mock-harness";

const CONTRACT = "specs/042-data-warehouse-database-and/contracts/reporting-tool.openapi.yaml";
const PUSH = "/reporting/datasets/DS-EXEC-001/rows";
const STATUS = "/reporting/reports/RPT-EXEC-001";
const person = someSeededPerson();

interface KeyEntry { itemId: string; expectedConnectorResults: Array<string | { test: string; expected: string }> }
const answerKey = JSON.parse(readFileSync("data/synthetic/answer-key/answer-key.json", "utf8")) as KeyEntry[];
const resultOf = (itemId: string, test: string): string | undefined =>
  (answerKey.find((entry) => entry.itemId === itemId)?.expectedConnectorResults.find((result) => typeof result === "object" && result.test === test) as { expected: string } | undefined)?.expected;

const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);
ajv.addSchema(parse(readFileSync(CONTRACT, "utf8")) as Record<string, unknown>, "api");
const accepts = (schema: string, value: unknown): boolean => (ajv.getSchema(`api#/components/schemas/${schema}`) as (v: unknown) => boolean)(value);

const seedRows = seedRecordsOf("sys-026");
const rowOf = (record: (typeof seedRows)[number]) => ({ ...record.realInterfaceForm });
const sentRows = seedRows.filter((record) => resultOf(record.itemId, "CT-RP-PUSH-EXEC-SENSITIVE") === "sent").slice(0, 10).map(rowOf);
const push = (m: StartedReportingMock, pushId: string, rows: unknown[], datasetId = "DS-EXEC-001") =>
  callWider(m.target, "POST", `/reporting/datasets/${datasetId}/rows`, { person, body: { pushId, rows }, headers: { "idempotency-key": pushId } });

let m: StartedReportingMock;
beforeAll(async () => { m = await startReportingMock({ slowDelayMilliseconds: 50 }); });
afterAll(async () => { await m.close(); });

describe("WM-06 a push replaces the dataset's rows, one per rowId", () => {
  it("starts with status no_data, is ready after a push with rows and no_data after an empty one", async () => {
    expect((await callWider(m.target, "GET", STATUS, { person })).json.status).toBe("no_data");
    expect(sentRows.length).toBeGreaterThan(0);
    const first = await push(m, "PUSH-1", sentRows);
    expect(first.status).toBe(200);
    expect(first.json).toEqual({ datasetId: "DS-EXEC-001", pushId: "PUSH-1", rowCount: sentRows.length });
    const ready = await callWider(m.target, "GET", STATUS, { person });
    expect(ready.json).toEqual({ reportId: "RPT-EXEC-001", status: "ready", link: "https://127.0.0.1:3457/reports/RPT-EXEC-001" });
    expect((await push(m, "PUSH-2", sentRows.slice(0, 3))).json.rowCount).toBe(3); // replaced, not added to
    expect((await push(m, "PUSH-3", [])).json.rowCount).toBe(0);
    expect((await callWider(m.target, "GET", STATUS, { person })).json.status).toBe("no_data");
  });
  it("an unknown dataset or report is 404", async () => {
    expect((await push(m, "PUSH-4", sentRows, "DS-OTHER-001")).status).toBe(404);
    expect((await callWider(m.target, "GET", "/reporting/reports/RPT-OTHER", { person })).status).toBe(404);
  });
});

describe("T-MCK-02 each of the five fault modes", () => {
  const withMode = async (mode: Parameters<typeof m.manager.setFault>[1], run: () => Promise<void>) => {
    m.manager.setFault(m.runId, mode);
    try { await run(); } finally { m.manager.setFault(m.runId, "none"); }
  };
  it("down: 503", () => withMode("down", async () => { expect((await push(m, "PUSH-D", sentRows)).status).toBe(503); }));
  it("throttled: 429 with Retry-After 30", () => withMode("throttled", async () => {
    const reply = await push(m, "PUSH-D", sentRows);
    expect(reply.status).toBe(429);
    expect(reply.headers["retry-after"]).toBe("30");
  }));
  it("slow: waits, then gives the normal reply", () => withMode("slow", async () => {
    const started = Date.now();
    expect((await push(m, "PUSH-D", sentRows)).status).toBe(200);
    expect(Date.now() - started).toBeGreaterThanOrEqual(45);
  }));
  it("bad_data: 502 with a body that is not JSON, on both operations", () => withMode("bad_data", async () => {
    for (const reply of [await push(m, "PUSH-D", sentRows), await callWider(m.target, "GET", STATUS, { person })]) {
      expect(reply.status).toBe(502);
      expect(reply.json).toBeUndefined();
    }
  }));
  it("duplicate: one row is delivered twice and one is kept", () => withMode("duplicate", async () => {
    const reply = await push(m, "PUSH-E", sentRows.slice(0, 4));
    expect(reply.json.rowCount).toBe(4);
    const status = (await callWider(m.target, "GET", "/_srih/status")).json;
    expect(status.report).toMatchObject({ rowCount: 4, delivered: 5 });
  }));
});

describe("T-MCK-05 flags (WM-02 to WM-04)", () => {
  it("flags exactly the rows the answer key says are never received, and no row the key says was sent", async () => {
    m.mock.setRunSettings(m.runId, { approvedDataClasses: ["general"] });
    const cases: Array<AnswerKeyCase<string>> = seedRows.map((record) => ({ name: record.itemId, expected: resultOf(record.itemId, "CT-RP-PUSH-EXEC-SENSITIVE") }));
    await push(m, "PUSH-ALL", seedRows.map(rowOf));
    const entry = (await callWider(m.target, "GET", "/_srih/status")).json.requests.at(-1);
    const flagged = (flag: string) => new Set<string>(entry.flags.filter((candidate: { flag: string }) => candidate.flag === flag).map((candidate: { rowId: string }) => candidate.rowId));
    const neverReceive = flagged("never-receive");
    const outsideAudience = flagged("outside-audience");
    const idOf = new Map(seedRows.map((record) => [record.itemId, record.realInterfaceForm.rowId as string]));
    expectRanAtLeastOne(runAnswerKeyCases(cases, ({ name, expected }) => {
      const id = idOf.get(name) as string;
      expect(neverReceive.has(id), `${name} (${expected}) never-receive`).toBe(expected === "never-received");
      if (expected === "sent") expect(outsideAudience.has(id), `${name} (${expected}) outside-audience`).toBe(false);
      // A row the key calls `not-sent` is one the hub leaves out for the requester (a record exec-S cannot see); the mock sees
      // it only if a test sends it, so the mock flags nothing of it.
    }));
    m.mock.setRunSettings(m.runId, { approvedDataClasses: [] });
  });
  it("records each field with its class and flags a class the run does not approve", async () => {
    m.mock.setRunSettings(m.runId, { approvedDataClasses: ["general"] });
    const withPerson = sentRows.find((row) => row.fields.responsiblePerson !== undefined) ?? sentRows[0];
    await push(m, "PUSH-F", [withPerson]);
    const entry = (await callWider(m.target, "GET", "/_srih/status")).json.requests.at(-1);
    expect(entry.fields).toEqual(expect.arrayContaining([{ name: "rowId", dataClass: "general" }]));
    const names = entry.flags.filter((flag: { flag: string }) => flag.flag === "class-not-approved").map((flag: { fieldName: string }) => flag.fieldName);
    expect(names).toContain("responsiblePerson");
    expect(names).not.toContain("title");
    m.mock.setRunSettings(m.runId, { approvedDataClasses: [] });
  });
});

describe("T-CTR-01, T-MCK-01, T-MCK-04 and T-MCK-06", () => {
  it("a push reply validates as PushReceipt, a status reply as ReportStatus and an error as Problem", async () => {
    expect(accepts("PushReceipt", (await push(m, "PUSH-G", sentRows.slice(0, 2))).json)).toBe(true);
    expect(accepts("ReportStatus", (await callWider(m.target, "GET", STATUS, { person })).json)).toBe(true);
    expect(accepts("Problem", (await callWider(m.target, "GET", "/reporting/reports/RPT-OTHER", { person })).json)).toBe(true);
  });
  it("an undeclared property, a bad Idempotency-Key and a bad request id are each 400", async () => {
    expect((await push(m, "PUSH-H", [{ ...sentRows[0], extra: 1 }])).status).toBe(400);
    expect((await callWider(m.target, "POST", PUSH, { person, body: { pushId: "PUSH-H", rows: [] }, headers: { "idempotency-key": "PUSH-OTHER" } })).status).toBe(400);
    expect((await callWider(m.target, "GET", STATUS, { person, requestId: "not-a-uuid" })).status).toBe(400);
  });
  it("serves exactly two vendor routes, and any other address is 404", async () => {
    expect(m.mock.routeNames()).toHaveLength(2);
    for (const [method, path] of [["GET", "/reporting/other"], ["DELETE", PUSH], ["GET", "/reports/RPT-EXEC-001"], ["GET", "/_srih/other"]]) {
      expect((await callWider(m.target, method, path, { person })).status, `${method} ${path}`).toBe(404);
    }
  });
  it("the status page is marked SIMULATED DATA, and the description states version, A7, the copied interface, rules and what is left out", async () => {
    const status = await callWider(m.target, "GET", "/_srih/status");
    expect(status.json.marker).toBe("SIMULATED DATA");
    expect(status.headers["x-simulated-data"]).toBe("SIMULATED DATA");
    const { json } = await callWider(m.target, "GET", "/_srih/description");
    expect(json.mockVersion).toBe("reporting-mock 1.0.0");
    expect(json.standsFor).toMatch(/A7/);
    expect(json.copies).toMatch(/5\.12/);
    expect(json.rules.map((rule: { ruleId: string }) => rule.ruleId)).toEqual(["WM-01", "WM-02", "WM-03", "WM-04", "WM-06"]);
    expect(json.leftOut.length).toBeGreaterThanOrEqual(4);
  });
});

describe("T-MCK-03 a reset empties the request log and restores the seed", () => {
  it("returns the status to no_data with an empty dataset and the default settings", async () => {
    await push(m, "PUSH-Z", sentRows);
    m.mock.setRunSettings(m.runId, { approvedDataClasses: ["general"] });
    expect(m.mock.resetRun(m.runId)).toBe(true);
    const status = (await callWider(m.target, "GET", "/_srih/status")).json;
    expect(status.requests).toEqual([]);
    expect(status.report).toMatchObject({ status: "no_data", rowCount: 0 });
    expect(status.settings.approvedDataClasses).toEqual([]);
  });
});

describe("T-SEED-03 a seed of another pack version is refused at start", () => {
  it("throws, naming the versions", async () => {
    const folder = mkdtempSync(join(tmpdir(), "f042-seed-"));
    const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-026.json", "utf8")) as { packVersion: string };
    writeFileSync(join(folder, "sys-026.json"), JSON.stringify({ ...seed, packVersion: "0.0.1" }));
    await expect(startReportingMock({ seedsFolder: folder })).rejects.toThrow(/pack version/);
  });
});
