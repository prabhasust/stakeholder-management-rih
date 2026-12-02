// The audit and labels mock (SYS-010) against its contract file (T086).
// TS-MOCK-01, TS-MOCK-03: each operation answers as declared, with Graph field names, paging by @odata.nextLink and the
// Graph error body; a throttled reply carries Retry-After; only mock tokens are accepted. Convergence feedback 1
// (OD-3 decisions 1 to 7) is tested here: the audit routes take an application token and the label routes a delegated one,
// the label lists are a setting served at a mock-only route, assign is metered and answers 202, and a label that declares a
// record is never applied. Counts come from the seed and the settings file, never from a fixed number.
// Contract: specs/008-audit-labels-security-monitoring/contracts/audit-labels-mock.openapi.yaml
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { BackendRouter } from "../../mocks/shared/backend-router";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { mountAuditLabelsMock } from "../../mocks/sys-010-audit-labels";
import { loadLabelSettings } from "../../packages/security-domain/src/labels/label-mapping";
import { setFault, startRun, type ConformanceRun } from "../support/conformance-harness";
import { targetFacts } from "../support/conformance-targets";
import { validateResponse, validateSchema } from "../support/contract-validator";
import { startMockServer, type RunningMockServer } from "../support/start-mock-server";

const CONTRACT = "specs/008-audit-labels-security-monitoring/contracts/audit-labels-mock.openapi.yaml";
const facts = targetFacts["audit-labels"];
const READ_ONLY = "MOCK-READONLY-PERSONA";
/** A fixed persona that is in no record's permittedViewers: it stands for a signed-in user who may see nothing. */
const SEES_NOTHING = "MOCK-BACKGROUND-SERVICE-PERSONA";
const MINUTE = 60_000;

interface SeedRecord {
  itemId: string;
  kind?: string;
  dateOffset: number;
  permittedViewers: string[];
  mockSeedForm: Record<string, unknown>;
}
const seedRecords = (JSON.parse(readFileSync("data/synthetic/seeds/sys-010.json", "utf8")) as { packVersion: string; records: SeedRecord[] }).records;
const packVersion = (JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")) as { packVersion: string }).packVersion;
const auditRows = seedRecords.filter((record) => record.kind === "audit-event" && !record.itemId.startsWith("FAULT-"));
const labelRows = seedRecords.filter((record) => record.kind === "document-labels");
const idsSeenBy = (persona: string): string[] => auditRows.filter((row) => row.permittedViewers.includes(persona)).map((row) => row.mockSeedForm.id as string);
const settings = loadLabelSettings(JSON.parse(readFileSync("infra/profiles/proposed/label-settings.simulation.json", "utf8")));

const FIRST_DOCUMENT = { drive: labelRows[0].mockSeedForm.driveId as string, item: labelRows[0].mockSeedForm.itemId as string };
// DOC-LABEL-001 holds the "sensitive" label in the seed; the two others used below are one level down and up.
const LABEL_SENSITIVE = "placeholder-label-sensitive";
const LABEL_GENERAL = "placeholder-label-general";
const LABEL_RESTRICTED = "placeholder-label-restricted";

let server: RunningMockServer;
beforeAll(async () => {
  const backendRouter = new BackendRouter();
  const manager = new MockRunManager();
  mountAuditLabelsMock(backendRouter, manager);
  server = await startMockServer({ backendRouter, manager });
});
afterAll(async () => {
  await server.stop();
});

interface Reply {
  status: number;
  body: any; // eslint-disable-line @typescript-eslint/no-explicit-any -- each test reads its own part; the contract check says what a reply holds
  retryAfter: string | null;
  contentType: string | null;
}

interface CallOptions {
  body?: unknown;
  bearer?: string;
  /** The mock-only token kind (`application` or `delegated`); `none` sends no header. */
  kind?: "application" | "delegated" | "none";
}

async function call(run: ConformanceRun, method: string, path: string, options: CallOptions = {}): Promise<Reply> {
  const headers: Record<string, string> = { authorization: `Bearer ${options.bearer ?? run.bearer}` };
  if (options.body !== undefined) headers["content-type"] = "application/json";
  if (options.kind !== "none" && options.kind !== undefined) headers["x-mock-token-kind"] = options.kind;
  const response = await fetch(path.startsWith("http") ? path : `${run.runAddress}/m365${path}`, {
    method,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : undefined, retryAfter: response.headers.get("retry-after"), contentType: response.headers.get("content-type") };
}

const asService = (options: CallOptions = {}): CallOptions => ({ kind: "application", ...options });
const forUser = (options: CallOptions = {}): CallOptions => ({ kind: "delegated", ...options });
const differences = (path: string, method: string, reply: Reply): string[] => validateResponse(CONTRACT, path, method, reply.status, reply.body);
const documentPath = (operation: string, document = FIRST_DOCUMENT): string => `/v1.0/drives/${document.drive}/items/${document.item}/${operation}`;

const WIDE_WINDOW = {
  displayName: "contract-test",
  filterStartDateTime: new Date(Date.now() - 24 * 60 * MINUTE).toISOString(),
  filterEndDateTime: new Date(Date.now() + 24 * 60 * MINUTE).toISOString(),
};

async function startQuery(run: ConformanceRun, window = WIDE_WINDOW): Promise<string> {
  const created = await call(run, "POST", "/v1.0/security/auditLog/queries", asService({ body: window }));
  expect(created.status).toBe(201);
  return created.body.id as string;
}

/** Every record of a query, following @odata.nextLink, and the number of pages it took. */
async function readAllRecords(run: ConformanceRun, queryId: string, top?: number): Promise<{ records: any[]; pages: number }> { // eslint-disable-line @typescript-eslint/no-explicit-any
  let next: string | undefined = `/v1.0/security/auditLog/queries/${queryId}/records${top ? `?$top=${top}` : ""}`;
  const records: any[] = []; // eslint-disable-line @typescript-eslint/no-explicit-any
  let pages = 0;
  while (next) {
    const page: Reply = await call(run, "GET", next, asService());
    expect(page.status).toBe(200);
    records.push(...page.body.value);
    pages += 1;
    next = page.body["@odata.nextLink"];
  }
  return { records, pages };
}

describe("TS-MOCK-01 FR-031 SIM-M365-01: the audit operations answer as the contract declares (decision 1: application token)", () => {
  it("starts a query, completes it at once and reads it back", async () => {
    const run = await startRun(facts, server.baseUrl);

    const created = await call(run, "POST", "/v1.0/security/auditLog/queries", asService({ body: WIDE_WINDOW }));
    const read = await call(run, "GET", `/v1.0/security/auditLog/queries/${created.body.id}`, asService());

    expect(created.status).toBe(201);
    expect(differences("/v1.0/security/auditLog/queries", "post", created)).toEqual([]);
    expect(created.body).toMatchObject({ displayName: WIDE_WINDOW.displayName, status: "succeeded" });
    expect(read.status).toBe(200);
    expect(differences("/v1.0/security/auditLog/queries/{queryId}", "get", read)).toEqual([]);
    expect(read.body).toEqual(created.body);
  });

  it("reads exactly the records this caller may see, with Graph field names (SIM-MCK-16)", async () => {
    const run = await startRun(facts, server.baseUrl);
    const queryId = await startQuery(run);

    const { records } = await readAllRecords(run, queryId);

    expect(records.map((record) => record.id).sort()).toEqual(idsSeenBy("MOCK-TEST-PERSONA").sort());
    for (const record of records) expect(validateSchema(CONTRACT, "AuditLogRecord", record), record.id).toEqual([]);
  });

  it("pages with @odata.nextLink and the last page has none; the pages together hold each record once", async () => {
    const run = await startRun(facts, server.baseUrl);
    const queryId = await startQuery(run);
    const top = 5;

    const first = await call(run, "GET", `/v1.0/security/auditLog/queries/${queryId}/records?$top=${top}`, asService());
    const all = await readAllRecords(run, queryId, top);

    expect(differences("/v1.0/security/auditLog/queries/{queryId}/records", "get", first)).toEqual([]);
    expect(first.body.value).toHaveLength(top);
    expect(first.body["@odata.nextLink"]).toMatch(/\$skiptoken=/);
    expect(all.pages).toBe(Math.ceil(idsSeenBy("MOCK-TEST-PERSONA").length / top));
    expect(new Set(all.records.map((record) => record.id)).size).toBe(all.records.length);
  });

  it("re-bases dates from the seed's offsets, so a record's time is the run's time plus its offset (SYN-SEED-03)", async () => {
    const run = await startRun(facts, server.baseUrl);
    const queryId = await startQuery(run);
    const { records } = await readAllRecords(run, queryId);
    const timeOf = (itemId: string): number => {
      const row = auditRows.find((candidate) => candidate.itemId === itemId)!;
      return Date.parse(records.find((record) => record.id === row.mockSeedForm.id).createdDateTime);
    };
    const offsetOf = (itemId: string): number => auditRows.find((candidate) => candidate.itemId === itemId)!.dateOffset;

    expect(timeOf("AUDIT-016") - timeOf("AUDIT-001")).toBe((offsetOf("AUDIT-016") - offsetOf("AUDIT-001")) * MINUTE);
    expect(Math.abs(timeOf("AUDIT-016") - (Date.now() + offsetOf("AUDIT-016") * MINUTE))).toBeLessThan(2 * MINUTE);
  });

  it("returns only the records inside the query's window", async () => {
    const run = await startRun(facts, server.baseUrl);
    const now = Date.now();
    const narrow = {
      displayName: "narrow",
      filterStartDateTime: new Date(now - 100 * MINUTE).toISOString(),
      filterEndDateTime: new Date(now + MINUTE).toISOString(),
    };
    const expected = auditRows
      .filter((row) => row.permittedViewers.includes("MOCK-TEST-PERSONA") && row.dateOffset >= -100 && row.dateOffset <= 1)
      .map((row) => row.mockSeedForm.id as string);

    const { records } = await readAllRecords(run, await startQuery(run, narrow));

    expect(expected.length).toBeGreaterThan(0);
    expect(records.map((record) => record.id).sort()).toEqual(expected.sort());
  });

  it("leaves out a record the caller's persona may not see, and keeps the access plant for the persona it names", async () => {
    const reader = await startRun(facts, server.baseUrl, READ_ONLY);
    const service = await startRun(facts, server.baseUrl);

    const readerRecords = (await readAllRecords(reader, await startQuery(reader))).records.map((record) => record.id).sort();
    const serviceRecords = (await readAllRecords(service, await startQuery(service))).records.map((record) => record.id).sort();

    expect(readerRecords).toEqual(idsSeenBy(READ_ONLY).sort());
    expect(serviceRecords).toEqual(idsSeenBy("MOCK-TEST-PERSONA").sort());
    const plants = auditRows.filter((row) => row.itemId.startsWith("PLANT-")).map((row) => row.mockSeedForm.id as string);
    expect(plants.length).toBeGreaterThan(0);
    for (const plant of plants) {
      const seenBy = auditRows.find((row) => row.mockSeedForm.id === plant)!.permittedViewers;
      expect(serviceRecords.includes(plant)).toBe(seenBy.includes("MOCK-TEST-PERSONA"));
      expect(readerRecords.includes(plant)).toBe(seenBy.includes(READ_ONLY));
    }
  });

  it("answers the Graph error body for an unknown query, a refused body and a skiptoken the mock did not issue", async () => {
    const run = await startRun(facts, server.baseUrl);
    const queryId = await startQuery(run);

    const unknown = await call(run, "GET", "/v1.0/security/auditLog/queries/no-such-query", asService());
    const extraField = await call(run, "POST", "/v1.0/security/auditLog/queries", asService({ body: { ...WIDE_WINDOW, userPrincipalName: "synthetic.person@example.invalid" } }));
    const backwards = await call(run, "POST", "/v1.0/security/auditLog/queries", asService({ body: { ...WIDE_WINDOW, filterStartDateTime: WIDE_WINDOW.filterEndDateTime, filterEndDateTime: WIDE_WINDOW.filterStartDateTime } }));
    const forged = await call(run, "GET", `/v1.0/security/auditLog/queries/${queryId}/records?$skiptoken=forged`, asService());
    const tooMany = await call(run, "GET", `/v1.0/security/auditLog/queries/${queryId}/records?$top=101`, asService());

    expect(unknown.status).toBe(404);
    expect(differences("/v1.0/security/auditLog/queries/{queryId}", "get", unknown)).toEqual([]);
    for (const refused of [extraField, backwards, forged, tooMany]) {
      expect(refused.status).toBe(400);
      expect(validateSchema(CONTRACT, "GraphErrorBody", refused.body)).toEqual([]);
    }
  });
});

describe("TS-MOCK-01 NFR-SEC-A06: the token kind separates the audit routes (application) from the label routes (delegated)", () => {
  it("refuses a delegated or an unstated token on an audit route with 403, and starts no query", async () => {
    const run = await startRun(facts, server.baseUrl);

    const delegated = await call(run, "POST", "/v1.0/security/auditLog/queries", forUser({ body: WIDE_WINDOW }));
    const unstated = await call(run, "POST", "/v1.0/security/auditLog/queries", { body: WIDE_WINDOW, kind: "none" });

    for (const refused of [delegated, unstated]) {
      expect(refused.status).toBe(403);
      expect(differences("/v1.0/security/auditLog/queries", "post", refused)).toEqual([]);
    }
  });

  it("refuses an application-only or an unstated token on every label route with 403, and changes nothing", async () => {
    const run = await startRun(facts, server.baseUrl);
    const before = (await call(run, "POST", documentPath("extractSensitivityLabels"), forUser())).body;
    const attempts: Array<[string, string, unknown]> = [
      ["POST", documentPath("assignSensitivityLabel"), { sensitivityLabelId: LABEL_RESTRICTED }],
      ["POST", documentPath("extractSensitivityLabels"), undefined],
      ["GET", documentPath("retentionLabel"), undefined],
      ["PATCH", documentPath("retentionLabel"), { name: settings.retentionLabels[0].displayName }],
    ];

    for (const [method, path, body] of attempts) {
      for (const kind of ["application", "none"] as const) {
        const refused = await call(run, method, path, { kind, body });
        expect(refused.status, `${method} ${path} ${kind}`).toBe(403);
        expect(validateSchema(CONTRACT, "GraphErrorBody", refused.body)).toEqual([]);
      }
    }
    expect((await call(run, "POST", documentPath("extractSensitivityLabels"), forUser())).body).toEqual(before);
    expect((await call(run, "GET", "/status", { kind: "none" })).body.labelAssignCalls).toBe(0);
  });
});

describe("TS-MOCK-01 FR-019 FR-020 decisions 2 to 6: the labels are applied and read for the signed-in user", () => {
  it("serves the configured label lists at a mock-only route, and the lists are the settings file's (decisions 2 and 6)", async () => {
    const run = await startRun(facts, server.baseUrl);

    const lists = await call(run, "GET", "/settings/labels", { kind: "none" });

    expect(lists.status).toBe(200);
    expect(differences("/settings/labels", "get", lists)).toEqual([]);
    expect(lists.body.sensitivityLabels).toEqual(settings.sensitivityLabels.map((label) => ({ id: label.id, name: label.name })));
    expect(lists.body.retentionLabels).toEqual(settings.retentionLabels);
  });

  it("has no Graph list operation for sensitivity or retention labels (decisions 2 and 6)", async () => {
    const run = await startRun(facts, server.baseUrl);

    for (const path of ["/v1.0/security/informationProtection/sensitivityLabels", "/v1.0/security/labels/retentionLabels"]) {
      expect((await call(run, "GET", path, forUser())).status, path).toBe(404);
    }
    expect(readFileSync(CONTRACT, "utf8")).not.toMatch(/informationProtection\/sensitivityLabels:|labels\/retentionLabels:/);
  });

  it("reads back the label the seed holds for each document", async () => {
    const run = await startRun(facts, server.baseUrl);

    for (const row of labelRows) {
      const document = { drive: row.mockSeedForm.driveId as string, item: row.mockSeedForm.itemId as string };
      const extract = await call(run, "POST", documentPath("extractSensitivityLabels", document), forUser());
      const retention = await call(run, "GET", documentPath("retentionLabel", document), forUser());

      expect(extract.status, row.itemId).toBe(200);
      expect(differences("/v1.0/drives/{driveId}/items/{itemId}/extractSensitivityLabels", "post", extract)).toEqual([]);
      expect(extract.body.labels).toEqual([{ sensitivityLabelId: row.mockSeedForm.sensitivityLabelId }]);
      expect(differences("/v1.0/drives/{driveId}/items/{itemId}/retentionLabel", "get", retention)).toEqual([]);
      expect(retention.body).toEqual({ name: row.mockSeedForm.retentionLabelName });
    }
  });

  it("applies a sensitivity label with 202 and no body, and reading it back gives the same label (TS-LBL-02)", async () => {
    const run = await startRun(facts, server.baseUrl);

    const assigned = await call(run, "POST", documentPath("assignSensitivityLabel"), forUser({ body: { sensitivityLabelId: LABEL_RESTRICTED, assignmentMethod: "standard" } }));
    const read = await call(run, "POST", documentPath("extractSensitivityLabels"), forUser());

    expect(assigned.status).toBe(202);
    expect(assigned.body).toBeUndefined();
    expect(read.body.labels).toEqual([{ sensitivityLabelId: LABEL_RESTRICTED }]);
  });

  it("decision 4: lowering a label needs a justification, and raising or repeating one does not", async () => {
    const run = await startRun(facts, server.baseUrl);
    await call(run, "POST", documentPath("assignSensitivityLabel"), forUser({ body: { sensitivityLabelId: LABEL_RESTRICTED } }));

    const withoutReason = await call(run, "POST", documentPath("assignSensitivityLabel"), forUser({ body: { sensitivityLabelId: LABEL_GENERAL } }));
    const stillRestricted = await call(run, "POST", documentPath("extractSensitivityLabels"), forUser());
    const withReason = await call(run, "POST", documentPath("assignSensitivityLabel"), forUser({ body: { sensitivityLabelId: LABEL_GENERAL, justificationText: "Reviewed by the owner" } }));
    const raised = await call(run, "POST", documentPath("assignSensitivityLabel"), forUser({ body: { sensitivityLabelId: LABEL_SENSITIVE } }));

    expect(withoutReason.status).toBe(400);
    expect(differences("/v1.0/drives/{driveId}/items/{itemId}/assignSensitivityLabel", "post", withoutReason)).toEqual([]);
    expect(stillRestricted.body.labels).toEqual([{ sensitivityLabelId: LABEL_RESTRICTED }]);
    expect(withReason.status).toBe(202);
    expect(raised.status).toBe(202);
  });

  it("refuses a label that is on no list, a field the contract does not declare, and an empty justification, changing nothing", async () => {
    const run = await startRun(facts, server.baseUrl);
    const before = (await call(run, "POST", documentPath("extractSensitivityLabels"), forUser())).body;

    const unlisted = await call(run, "POST", documentPath("assignSensitivityLabel"), forUser({ body: { sensitivityLabelId: "label-made-up" } }));
    const extra = await call(run, "POST", documentPath("assignSensitivityLabel"), forUser({ body: { sensitivityLabelId: LABEL_RESTRICTED, stakeholderWorkEmail: "synthetic.person@example.invalid" } }));
    const emptyReason = await call(run, "POST", documentPath("assignSensitivityLabel"), forUser({ body: { sensitivityLabelId: LABEL_RESTRICTED, justificationText: "" } }));

    for (const refused of [unlisted, extra, emptyReason]) expect(refused.status).toBe(400);
    expect((await call(run, "POST", documentPath("extractSensitivityLabels"), forUser())).body).toEqual(before);
  });

  it("counts every assign call that reaches it on the status page, and reports the monthly cap setting (decision 4)", async () => {
    const run = await startRun(facts, server.baseUrl);
    const startingStatus = (await call(run, "GET", "/status", { kind: "none" })).body;

    await call(run, "POST", documentPath("assignSensitivityLabel"), forUser({ body: { sensitivityLabelId: LABEL_RESTRICTED } }));
    await call(run, "POST", documentPath("assignSensitivityLabel"), forUser({ body: { sensitivityLabelId: LABEL_RESTRICTED } }));
    await call(run, "POST", documentPath("extractSensitivityLabels"), forUser());
    const status = await call(run, "GET", "/status", { kind: "none" });

    expect(differences("/status", "get", status)).toEqual([]);
    expect(startingStatus.labelAssignCalls).toBe(0);
    expect(status.body.labelAssignCalls).toBe(2);
    expect(status.body.labelChanges).toBe(2);
    expect(status.body.monthlyLabelCallCap).toBe(settings.monthlyLabelCallCap);
  });

  it("applies a retention label that is on the list, and reads it back", async () => {
    const run = await startRun(facts, server.baseUrl);
    const name = settings.retentionLabels[0].displayName;

    const applied = await call(run, "PATCH", documentPath("retentionLabel"), forUser({ body: { name } }));
    const read = await call(run, "GET", documentPath("retentionLabel"), forUser());

    expect(applied.status).toBe(200);
    expect(differences("/v1.0/drives/{driveId}/items/{itemId}/retentionLabel", "patch", applied)).toEqual([]);
    expect(read.body).toEqual({ name });
  });

  it("decision 5: a retention label that declares a record is refused with 403 and nothing changes; a name on no list is 400", async () => {
    const run = await startRun(facts, server.baseUrl);
    const before = (await call(run, "GET", documentPath("retentionLabel"), forUser())).body;

    const record = await call(run, "PATCH", documentPath("retentionLabel"), forUser({ body: { name: "placeholder-retention-record" } }));
    const unknown = await call(run, "PATCH", documentPath("retentionLabel"), forUser({ body: { name: "placeholder-retention-unknown" } }));

    expect(record.status).toBe(403);
    expect(unknown.status).toBe(400);
    expect(validateSchema(CONTRACT, "GraphErrorBody", record.body)).toEqual([]);
    expect((await call(run, "GET", documentPath("retentionLabel"), forUser())).body).toEqual(before);
  });

  it("D-LBL: a signed-in user who may not see the document gets not found for every label call, and nothing changes", async () => {
    const outsider = await startRun(facts, server.baseUrl, SEES_NOTHING);
    const owner = await startRun(facts, server.baseUrl);
    const calls: Array<[string, string, unknown]> = [
      ["POST", documentPath("extractSensitivityLabels"), undefined],
      ["GET", documentPath("retentionLabel"), undefined],
      ["POST", documentPath("assignSensitivityLabel"), { sensitivityLabelId: LABEL_RESTRICTED }],
      ["PATCH", documentPath("retentionLabel"), { name: settings.retentionLabels[0].displayName }],
    ];

    for (const [method, path, body] of calls) {
      const reply = await call(outsider, method, path, forUser({ body }));
      expect(reply.status, `${method} ${path}`).toBe(404);
      expect(validateSchema(CONTRACT, "GraphErrorBody", reply.body)).toEqual([]);
    }
    expect((await call(owner, "POST", documentPath("extractSensitivityLabels"), forUser())).body.labels)
      .toEqual([{ sensitivityLabelId: labelRows[0].mockSeedForm.sensitivityLabelId }]);
  });

  it("a document the mock does not hold is not found", async () => {
    const run = await startRun(facts, server.baseUrl);
    const unknownDocument = { drive: "SIM-DRIVE-99", item: "SIM-ITEM-999" };

    expect((await call(run, "POST", documentPath("extractSensitivityLabels", unknownDocument), forUser())).status).toBe(404);
    expect((await call(run, "POST", documentPath("assignSensitivityLabel", unknownDocument), forUser({ body: { sensitivityLabelId: LABEL_RESTRICTED } }))).status).toBe(404);
  });

  it("reset puts the labels and the call count back to the seed", async () => {
    const run = await startRun(facts, server.baseUrl);
    await call(run, "POST", documentPath("assignSensitivityLabel"), forUser({ body: { sensitivityLabelId: LABEL_RESTRICTED } }));

    const reset = await fetch(`${server.baseUrl}/v1/mock-runs/${run.runId}/reset`, { method: "POST", headers: { authorization: `Bearer ${run.bearer}` } });

    expect(reset.status).toBe(204);
    const status = (await call(run, "GET", "/status", { kind: "none" })).body;
    expect(status.labelAssignCalls).toBe(0);
    expect((await call(run, "POST", documentPath("extractSensitivityLabels"), forUser())).body.labels)
      .toEqual([{ sensitivityLabelId: labelRows[0].mockSeedForm.sensitivityLabelId }]);
  });
});

describe("TS-MOCK-03 SIM-M365-02 SIM-M365-04: faults, Retry-After and tokens", () => {
  it("answers 429 with Retry-After and the Graph error body when throttled, on a Graph route", async () => {
    const run = await startRun(facts, server.baseUrl);
    await setFault(server.baseUrl, run, "throttled");

    const reply = await call(run, "POST", "/v1.0/security/auditLog/queries", asService({ body: WIDE_WINDOW }));

    expect(reply.status).toBe(429);
    expect(reply.retryAfter).toBe("30");
    expect(differences("/v1.0/security/auditLog/queries", "post", reply)).toEqual([]);
  });

  it("answers 503 with the Graph error body when down, and a label call changes nothing", async () => {
    const run = await startRun(facts, server.baseUrl);
    await setFault(server.baseUrl, run, "down");

    const audit = await call(run, "POST", "/v1.0/security/auditLog/queries", asService({ body: WIDE_WINDOW }));
    const label = await call(run, "POST", documentPath("assignSensitivityLabel"), forUser({ body: { sensitivityLabelId: LABEL_RESTRICTED } }));

    expect(audit.status).toBe(503);
    expect(differences("/v1.0/security/auditLog/queries", "post", audit)).toEqual([]);
    expect(label.status).toBe(503);
    await setFault(server.baseUrl, run, "none");
    expect((await call(run, "GET", "/status", { kind: "none" })).body.labelChanges).toBe(0);
  });

  it("in duplicate mode one record is served twice; in bad-data mode one record is malformed; only then are the fixtures served", async () => {
    const run = await startRun(facts, server.baseUrl);
    const queryId = await startQuery(run);
    const normal = (await readAllRecords(run, queryId)).records;

    await setFault(server.baseUrl, run, "duplicate");
    const duplicated = (await readAllRecords(run, queryId)).records;
    await setFault(server.baseUrl, run, "bad_data");
    const malformed = (await readAllRecords(run, queryId)).records;

    expect(new Set(normal.map((record) => record.id)).size).toBe(normal.length);
    expect(duplicated).toHaveLength(normal.length + 1);
    expect(new Set(duplicated.map((record) => record.id)).size).toBe(normal.length);
    expect(malformed).toHaveLength(normal.length + 1);
    const refused = malformed.filter((record) => validateSchema(CONTRACT, "AuditLogRecord", record).length > 0);
    expect(refused).toHaveLength(1);
  });

  it("refuses a token that is not a mock token with 401, and another run's token, in the Graph error body", async () => {
    const run = await startRun(facts, server.baseUrl);
    const otherRun = await startRun(facts, server.baseUrl);
    const realLooking = "eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiJ4In0.c2ln";

    const notMock = await call(run, "GET", "/status", { bearer: realLooking, kind: "none" });
    const wrongRun = await call(run, "GET", "/status", { bearer: otherRun.bearer, kind: "none" });

    for (const refused of [notMock, wrongRun]) {
      expect(refused.status).toBe(401);
      expect(refused.contentType).toContain("application/json");
      expect(validateSchema(CONTRACT, "GraphErrorBody", refused.body)).toEqual([]);
    }
  });
});

describe("FR-032 SIM-MCK-07 SIM-MCK-10: the status page and the received fields", () => {
  it("names the mock, its version, the interface it copies and the pack version of its seed", async () => {
    const run = await startRun(facts, server.baseUrl);

    const status = await call(run, "GET", "/status", { kind: "none" });

    expect(differences("/status", "get", status)).toEqual([]);
    expect(status.body).toMatchObject({ mock: "sys-010", mockVersion: "1.1.0", seedPackVersion: packVersion, auditRecordCount: auditRows.length });
    expect(status.body.copiesInterface).toContain("Microsoft Graph v1.0");
  });

  it("records every field received with its class, and approves only general and security", async () => {
    const run = await startRun(facts, server.baseUrl);
    await call(run, "POST", "/v1.0/security/auditLog/queries", asService({ body: WIDE_WINDOW }));
    await call(run, "POST", documentPath("assignSensitivityLabel"), forUser({ body: { sensitivityLabelId: LABEL_RESTRICTED, workEmail: "synthetic.person@example.invalid" } }));

    const fields = await call(run, "GET", "/received-fields", { kind: "none" });

    expect(differences("/received-fields", "get", fields)).toEqual([]);
    const named = new Map<string, { dataClass: string; approved: boolean }>(fields.body.fields.map((field: { field: string; dataClass: string; approved: boolean }) => [field.field, field]));
    expect(named.get("filterStartDateTime")).toMatchObject({ dataClass: "security", approved: true });
    expect(named.get("sensitivityLabelId")).toMatchObject({ dataClass: "general", approved: true });
    expect(named.get("workEmail")?.approved).toBe(false);
  });
});
