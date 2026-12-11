// F-027 T016 (T-CTR-03; FR-040, SIM-CON-03, SIM-MCK-01, SIM-M365-01, SIM-M365-02): the reports mock serves the paths of
// the vendor contract and no other, and every reply, fault and error fits that contract with no undeclared property.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { parse } from "yaml";
import { FIXED_VIEWERS } from "../../data/synthetic/reports-answer-key";
import {
  callReports, contractProblems, queryBody, queryRows, QUERIES_PATH, REFRESHES_PATH, REPORT_PATH, rowsOf,
  startReportsMockAlone, VENDOR_CONTRACT, type RunningReportsMock,
} from "../helpers/reports-mock-harness";

const VIEWER = FIXED_VIEWERS["V4-EXEC-RES"];
const TABLES = ["Organisations", "Stakeholders", "Interactions", "InteractionLinks", "InteractionTopics", "Commitments", "Risks", "ArtefactLinks"];
const OTHER_ID = "00000000-0000-5000-8000-000000000000";

let running: RunningReportsMock;
beforeAll(async () => { running = await startReportsMockAlone({ slowDelayMilliseconds: 50 }); });
afterAll(async () => { await running.close(); });
beforeEach(() => { running.manager.setFault(running.runId, "none"); });

const getReport = () => callReports(running, "GET", REPORT_PATH, { viewer: VIEWER });
const getRefreshes = () => callReports(running, "GET", REFRESHES_PATH, { viewer: VIEWER });
const postQuery = (body: unknown) => callReports(running, "POST", QUERIES_PATH, { viewer: VIEWER, body });

describe("T-CTR-03 the three operations answer in the contract's shapes", () => {
  it("the report details fit the Report schema", async () => {
    const reply = await getReport();
    expect(reply.status).toBe(200);
    expect(contractProblems("schemas", "Report", reply.json)).toEqual([]);
  });

  it.each(TABLES)("the %s rows fit the reply schema and the table's own schema", async (table) => {
    const reply = await queryRows(running, table, { viewer: VIEWER });
    expect(reply.status).toBe(200);
    expect(contractProblems("schemas", "ExecuteQueriesResponse", reply.json)).toEqual([]);
    expect(rowsOf(reply).length).toBeGreaterThan(0);
    expect(rowsOf(reply).flatMap((row) => contractProblems("x-dataset", table, row))).toEqual([]);
  });

  it("the refresh history fits the RefreshHistory schema", async () => {
    const reply = await getRefreshes();
    expect(reply.status).toBe(200);
    expect(contractProblems("schemas", "RefreshHistory", reply.json)).toEqual([]);
  });
});

describe("T-CTR-03 errors fit the vendor error body", () => {
  it.each([
    ["an unknown report id", () => callReports(running, "GET", REPORT_PATH.replace(/reports\/.*/, `reports/${OTHER_ID}`), { viewer: VIEWER }), 404],
    ["an unknown dataset id", () => callReports(running, "GET", REFRESHES_PATH.replace(/datasets\/[0-9a-f-]+/, `datasets/${OTHER_ID}`), { viewer: VIEWER }), 404],
    ["an unknown group id", () => callReports(running, "POST", QUERIES_PATH.replace(/groups\/[0-9a-f-]+/, `groups/${OTHER_ID}`), { viewer: VIEWER, body: queryBody("Risks") }), 404],
    ["a query that is not the fixed one", () => postQuery({ queries: [{ query: "EVALUATE FILTER('Risks', TRUE)" }], serializerSettings: { includeNulls: true } }), 400],
    ["a body with an extra field", () => postQuery({ ...queryBody("Risks"), impersonatedUserName: "x" }), 400],
    ["a refresh read without $top=1", () => callReports(running, "GET", REFRESHES_PATH.replace("$top=1", "$top=50"), { viewer: VIEWER }), 400],
    ["a call with no request id", () => callReports(running, "GET", REPORT_PATH, { viewer: VIEWER, requestId: null }), 400],
    ["a call with no token", () => callReports(running, "GET", REPORT_PATH, {}), 401],
  ])("%s", async (_name, call, status) => {
    const reply = await call();
    expect(reply.status).toBe(status);
    expect(contractProblems("schemas", "VendorError", reply.json)).toEqual([]);
  });

  it("more rows than the run's row cap is 400 (RPT-07)", async () => {
    const capped = await startReportsMockAlone({ rowCap: 1 });
    try {
      const reply = await queryRows(capped, "Organisations", { viewer: VIEWER });
      expect(reply.status).toBe(400);
      expect(contractProblems("schemas", "VendorError", reply.json)).toEqual([]);
    } finally {
      await capped.close();
    }
  });
});

describe("T-CTR-03 the five faults reply as the contract allows, or break it where the fault is bad data", () => {
  const rows = () => queryRows(running, "Organisations", { viewer: VIEWER });

  it.each([["down", 503], ["throttled", 429]] as const)("%s is a vendor error body", async (mode, status) => {
    running.manager.setFault(running.runId, mode);
    const reply = await rows();
    expect(reply.status).toBe(status);
    expect(contractProblems("schemas", "VendorError", reply.json)).toEqual([]);
    if (mode === "throttled") expect(Number(reply.headers["retry-after"])).toBeGreaterThan(0);
  });

  it("slow still answers in the contract's shape, after the wait", async () => {
    running.manager.setFault(running.runId, "slow");
    const startedAt = Date.now();
    const reply = await rows();
    expect(Date.now() - startedAt).toBeGreaterThanOrEqual(50);
    expect(contractProblems("schemas", "ExecuteQueriesResponse", reply.json)).toEqual([]);
  });

  it("duplicate gives the first row twice", async () => {
    const normal = rowsOf(await rows());
    running.manager.setFault(running.runId, "duplicate");
    expect(rowsOf(await rows())).toEqual([...normal, normal[0]]);
  });

  it("bad_data breaks the table's schema, the report and the refresh history", async () => {
    running.manager.setFault(running.runId, "bad_data");
    const badRows = rowsOf(await rows());
    expect(badRows.flatMap((row) => contractProblems("x-dataset", "Organisations", row))).not.toEqual([]);
    expect(contractProblems("schemas", "Report", (await getReport()).json)).not.toEqual([]);
    expect(contractProblems("schemas", "RefreshHistory", (await getRefreshes()).json)).not.toEqual([]);
  });
});

describe("T-CTR-03 the routes are exactly the contract's paths", () => {
  const document = parse(readFileSync(VENDOR_CONTRACT, "utf8")) as { paths: Record<string, Record<string, unknown>> };
  const operations = Object.entries(document.paths).flatMap(([path, item]) =>
    ["get", "post", "put", "patch", "delete"].filter((method) => method in item).map((method) => `${method.toUpperCase()} ${path}`));

  it("lists the contract's operations and no other", () => {
    expect(running.mock.vendorRoutes().sort()).toEqual(operations.sort());
  });

  it.each([
    ["GET", REPORT_PATH.replace(/\/reports\/.*/, "/reports")],
    ["DELETE", REPORT_PATH],
    ["GET", QUERIES_PATH],
    ["POST", REFRESHES_PATH],
  ])("%s %s is not served", async (method, path) => {
    expect((await callReports(running, method, path, { viewer: VIEWER })).status).toBe(404);
  });
});
