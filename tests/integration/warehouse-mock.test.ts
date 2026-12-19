// F-042 T011 (FR-023, FR-024, FR-025, SIM-MCK-01, SIM-MCK-04 to SIM-MCK-07, SIM-MCK-10, SIM-MCK-15 to SIM-MCK-17, SYN-SEED-04,
// SYN-TIM-01, NFR-INT-09): the warehouse mock on its own. T-MCK-01 to T-MCK-06, T-CTR-01, WM-05, the two reconciliation
// faults, T-SEED-03 and T-SEED-04. What a flagged row is comes from the answer key (P10); each such test counts its cases
// through the T039 helper and fails on 0. T-ID-02 is in tests/security/warehouse-mock-security.test.ts.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { parse } from "yaml";
import { loadChecksum } from "../../connectors/shared/load-checksum";
import { expectRanAtLeastOne, runAnswerKeyCases, type AnswerKeyCase } from "../helpers/answer-key-cases";
import { callWider, seedRecordsOf, someSeededPerson, startWarehouseMock, type StartedWarehouseMock } from "../helpers/wider-mock-harness";

const CONTRACT = "specs/042-data-warehouse-database-and/contracts/data-warehouse.openapi.yaml";
const LOADS = "/warehouse/loads";
const person = someSeededPerson();

interface KeyEntry { itemId: string; expectedConnectorResults: Array<string | { test: string; expected: string }> }
const answerKey = JSON.parse(readFileSync("data/synthetic/answer-key/answer-key.json", "utf8")) as KeyEntry[];
const resultOf = (itemId: string, test: string): string | undefined =>
  (answerKey.find((entry) => entry.itemId === itemId)?.expectedConnectorResults.find((result) => typeof result === "object" && result.test === test) as { expected: string } | undefined)?.expected;

// The independent reading of the contract: written apart from the mock, with undeclared properties refused (T-CTR-01).
const contract = parse(readFileSync(CONTRACT, "utf8")) as Record<string, unknown>;
const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);
ajv.addSchema(contract, "api");
const accepts = (schema: string, value: unknown): boolean => (ajv.getSchema(`api#/components/schemas/${schema}`) as (v: unknown) => boolean)(value);

const seedRows = seedRecordsOf("sys-016");
interface SentRow { sourceRecordId: string; sourceTable: string; scope: string; sensitivity: string; loadTime: string; fields: Record<string, unknown> }
const rowOf = (record: (typeof seedRows)[number]): SentRow => ({ ...record.realInterfaceForm, loadTime: "2026-12-01T00:00:00.000Z" }) as SentRow;
const validRows = seedRows.filter((record) => resultOf(record.itemId, "CT-WH-LOAD-NETWORK-GENERAL") === "loaded").slice(0, 12).map(rowOf);
const loadBody = (loadId: string, rows: unknown[]) => ({ loadId, loadTime: "2026-12-01T00:00:00.000Z", rows });
const post = (m: StartedWarehouseMock, loadId: string, rows: unknown[], extra: { runCredential?: string | null } = {}) =>
  callWider(m.target, "POST", LOADS, { person, body: loadBody(loadId, rows), headers: { "idempotency-key": loadId }, ...extra });

let m: StartedWarehouseMock;
beforeAll(async () => { m = await startWarehouseMock({ slowDelayMilliseconds: 60 }); });
afterAll(async () => { await m.close(); });

describe("T-MCK-01 the mock serves only the contract's operations and its /_srih/ pages", () => {
  it("serves exactly two vendor routes", () => {
    expect(m.mock.routeNames()).toHaveLength(2);
  });
  it.each([["GET", "/warehouse/other"], ["DELETE", LOADS], ["GET", "/"], ["GET", "/_srih/other"], ["POST", "/warehouse/loads/LOAD-1"]])("%s %s gives 404", async (method, path) => {
    expect((await callWider(m.target, method, path, { person })).status).toBe(404);
  });
});

describe("T-MCK-04 the status page is marked SIMULATED DATA", () => {
  it("says so in the body and in a header", async () => {
    const reply = await callWider(m.target, "GET", "/_srih/status");
    expect(reply.status).toBe(200);
    expect(reply.json.marker).toBe("SIMULATED DATA");
    expect(reply.headers["x-simulated-data"]).toBe("SIMULATED DATA");
  });
});

describe("T-MCK-06 the description", () => {
  it("states its version, A7, the interface it copies, rules WM-01 to WM-05 and what it leaves out", async () => {
    const { json } = await callWider(m.target, "GET", "/_srih/description");
    expect(json.mockVersion).toBe("warehouse-mock 1.0.0");
    expect(json.standsFor).toMatch(/A7/);
    expect(json.copies).toMatch(/5\.10/);
    expect(json.rules.map((rule: { ruleId: string }) => rule.ruleId)).toEqual(["WM-01", "WM-02", "WM-03", "WM-04", "WM-05"]);
    expect(json.leftOut.length).toBeGreaterThanOrEqual(5);
  });
});

describe("WM-05 rows are held one per (loadId, sourceRecordId)", () => {
  it("replaces the rows of the same loadId and answers a status that reconciles", async () => {
    expect((await post(m, "LOAD-A", validRows.slice(0, 5))).status).toBe(202);
    const second = await post(m, "LOAD-A", validRows.slice(0, 3));
    expect(second.status).toBe(202);
    expect(second.json).toMatchObject({ loadId: "LOAD-A", status: "complete", rowCount: 3, checksum: loadChecksum(validRows.slice(0, 3)) });
    const status = await callWider(m.target, "GET", `${LOADS}/LOAD-A`, { person });
    expect(status.json.rowCount).toBe(3);
  });
  it("answers 404 for a load the run does not hold", async () => {
    expect((await callWider(m.target, "GET", `${LOADS}/LOAD-NONE`, { person })).status).toBe(404);
  });
  it("failAfterRows: 4 keeps 4 rows, then answers 503, and the status says failed", async () => {
    m.mock.setRunSettings(m.runId, { failAfterRows: 4 });
    expect((await post(m, "LOAD-B", validRows)).status).toBe(503);
    const status = await callWider(m.target, "GET", `${LOADS}/LOAD-B`, { person });
    expect(status.json).toMatchObject({ status: "failed", rowCount: 4 });
    m.mock.setRunSettings(m.runId, { failAfterRows: undefined });
    expect((await post(m, "LOAD-B", validRows)).json.rowCount).toBe(validRows.length);
  });
});

describe("reconciliationFault", () => {
  it("extra_row holds one more row, so the count and the checksum differ", async () => {
    await post(m, "LOAD-C", validRows.slice(0, 4));
    m.mock.setRunSettings(m.runId, { reconciliationFault: "extra_row" });
    const { json } = await callWider(m.target, "GET", `${LOADS}/LOAD-C`, { person });
    expect(json.rowCount).toBe(5);
    expect(json.checksum).not.toBe(loadChecksum(validRows.slice(0, 4)));
    m.mock.setRunSettings(m.runId, { reconciliationFault: undefined });
  });
  it("changed_value keeps the count and changes only the checksum", async () => {
    m.mock.setRunSettings(m.runId, { reconciliationFault: "changed_value" });
    const { json } = await callWider(m.target, "GET", `${LOADS}/LOAD-C`, { person });
    expect(json.rowCount).toBe(4);
    expect(json.checksum).not.toBe(loadChecksum(validRows.slice(0, 4)));
    m.mock.setRunSettings(m.runId, { reconciliationFault: undefined });
  });
});

describe("T-MCK-02 each of the five fault modes", () => {
  const withMode = async (mode: Parameters<typeof m.manager.setFault>[1], run: () => Promise<void>) => {
    m.manager.setFault(m.runId, mode);
    try { await run(); } finally { m.manager.setFault(m.runId, "none"); }
  };
  it("down: 503", () => withMode("down", async () => { expect((await post(m, "LOAD-D", validRows)).status).toBe(503); }));
  it("throttled: 429 with Retry-After 30", () => withMode("throttled", async () => {
    const reply = await post(m, "LOAD-D", validRows);
    expect(reply.status).toBe(429);
    expect(reply.headers["retry-after"]).toBe("30");
  }));
  it("slow: waits, then gives the normal reply", () => withMode("slow", async () => {
    const started = Date.now();
    expect((await post(m, "LOAD-D", validRows)).status).toBe(202);
    expect(Date.now() - started).toBeGreaterThanOrEqual(55);
  }));
  it("bad_data: 502 with a body that is not JSON", () => withMode("bad_data", async () => {
    const reply = await post(m, "LOAD-D", validRows);
    expect(reply.status).toBe(502);
    expect(reply.json).toBeUndefined();
  }));
  it("duplicate: the last row is delivered twice and one row is kept", () => withMode("duplicate", async () => {
    const reply = await post(m, "LOAD-E", validRows.slice(0, 6));
    expect(reply.status).toBe(202);
    expect(reply.json.rowCount).toBe(6);
    expect(reply.json.checksum).toBe(loadChecksum(validRows.slice(0, 6)));
    const held = (await callWider(m.target, "GET", "/_srih/status")).json.loads.find((load: { loadId: string }) => load.loadId === "LOAD-E");
    expect(held).toMatchObject({ rowCount: 6, delivered: 7 }); // the last row arrived twice; one is kept (WM-05)
  }));
});

describe("T-MCK-05 a received row or field is recorded and flagged (WM-02 to WM-04)", () => {
  it("records every field with its class, and flags a class the run does not approve", async () => {
    m.mock.setRunSettings(m.runId, { approvedDataClasses: ["general"] });
    const personal = validRows.find((row) => row.fields.responsiblePerson !== undefined) ?? validRows[0];
    await post(m, "LOAD-F", [personal]);
    const entry = (await callWider(m.target, "GET", "/_srih/status")).json.requests.at(-1);
    expect(entry.fields).toEqual(expect.arrayContaining([{ name: "sourceRecordId", dataClass: "general" }]));
    const flagged = entry.flags.filter((flag: { flag: string }) => flag.flag === "class-not-approved").map((flag: { fieldName: string }) => flag.fieldName);
    expect(flagged).toContain("responsiblePerson");
    expect(flagged).not.toContain("subject");
    m.mock.setRunSettings(m.runId, { approvedDataClasses: [] });
  });

  it("flags exactly the rows the answer key says are never received, and no other", async () => {
    // Test input: every seed row as a load body. Expected: the answer key's `never-received` items (P10).
    const cases: Array<AnswerKeyCase<string>> = seedRows.map((record) => ({ name: record.itemId, expected: resultOf(record.itemId, "CT-WH-LOAD-NETWORK-GENERAL") }));
    const sent = seedRows.map(rowOf);
    for (let start = 0; start < sent.length; start += 100) await post(m, `LOAD-ALL-${start}`, sent.slice(start, start + 100));
    const entries = (await callWider(m.target, "GET", "/_srih/status")).json.requests.filter((entry: { operation: string }) => entry.operation === "submitLoad").slice(-Math.ceil(sent.length / 100));
    const flaggedIds = new Set<string>(entries.flatMap((entry: { flags: Array<{ rowId?: string; flag: string }> }) => entry.flags.filter((flag) => flag.flag === "never-receive").map((flag) => flag.rowId as string)));
    const idOf = new Map(seedRows.map((record) => [record.itemId, record.realInterfaceForm.sourceRecordId as string]));
    expectRanAtLeastOne(runAnswerKeyCases(cases, ({ name, expected }) => {
      expect(flaggedIds.has(idOf.get(name) as string), `${name} (${expected})`).toBe(expected === "never-received");
    }));
  });
});

describe("T-CTR-01 every reply fits the contract, and an undeclared property is refused", () => {
  it("a load reply and a status reply validate as LoadStatus", async () => {
    const accepted = await post(m, "LOAD-G", validRows.slice(0, 2));
    expect(accepted.status).toBe(202);
    expect(accepts("LoadStatus", accepted.json)).toBe(true);
    expect(accepts("LoadStatus", (await callWider(m.target, "GET", `${LOADS}/LOAD-G`, { person })).json)).toBe(true);
  });
  it("an error reply validates as Problem", async () => {
    const reply = await callWider(m.target, "GET", `${LOADS}/LOAD-NONE`, { person });
    expect(accepts("Problem", reply.json)).toBe(true);
  });
  it("a row with an undeclared property, a bad Idempotency-Key and 0 rows are each 400", async () => {
    expect((await post(m, "LOAD-H", [{ ...validRows[0], extra: 1 }])).status).toBe(400);
    expect((await callWider(m.target, "POST", LOADS, { person, body: loadBody("LOAD-H", validRows), headers: { "idempotency-key": "LOAD-OTHER" } })).status).toBe(400);
    expect((await post(m, "LOAD-H", [])).status).toBe(400);
    expect((await callWider(m.target, "GET", `${LOADS}/LOAD-A`, { person, requestId: "not-a-uuid" })).status).toBe(400);
  });
});

describe("T-MCK-03 a reset empties the request log and restores the seed", () => {
  it("holds no load and no request after a reset", async () => {
    await post(m, "LOAD-Z", validRows.slice(0, 2));
    m.mock.setRunSettings(m.runId, { failAfterRows: 1 });
    expect(m.mock.resetRun(m.runId)).toBe(true);
    const status = (await callWider(m.target, "GET", "/_srih/status")).json;
    expect(status.requests).toEqual([]); // the /_srih/ pages are not vendor calls, so reading this one logs nothing
    expect(status.loads).toEqual([]);
    expect(status.settings.failAfterRows).toBeUndefined();
    expect(status.settings.approvedDataClasses).toEqual([]);
  });
});

describe("T-SEED-03 and T-SEED-04", () => {
  it("a seed of another pack version is refused at start", () => {
    const folder = mkdtempSync(join(tmpdir(), "f042-seed-"));
    const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-016.json", "utf8")) as { packVersion: string };
    writeFileSync(join(folder, "sys-016.json"), JSON.stringify({ ...seed, packVersion: "0.0.1" }));
    return startWarehouseMock({ seedsFolder: folder }).then(() => { throw new Error("The mock started on a seed of another pack version."); }, (error: Error) => {
      expect(error.message).toMatch(/pack version/);
    });
  });

  it("dates are re-based to the run's day at start and again at reset", async () => {
    const day1 = new Date("2026-12-01T00:00:00Z");
    const day2 = new Date("2026-12-11T00:00:00Z");
    const one = await startWarehouseMock({ simulationNow: day1 });
    const two = await startWarehouseMock({ simulationNow: day2 });
    try {
      const firstOf = (started: StartedWarehouseMock) => started.mock.stateOf(started.runId)!.seedItems[0];
      const offset = seedRecordsOf("sys-016")[0].dateOffset;
      expect(firstOf(one).datedAt).toBe(new Date(day1.getTime() + offset * 86_400_000).toISOString());
      expect(Date.parse(firstOf(two).datedAt) - Date.parse(firstOf(one).datedAt)).toBe(10 * 86_400_000);
      one.mock.resetRun(one.runId);
      expect(firstOf(one).datedAt).toBe(new Date(day1.getTime() + offset * 86_400_000).toISOString());
    } finally {
      await one.close();
      await two.close();
    }
  });
});
