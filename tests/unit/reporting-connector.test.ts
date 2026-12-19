// F-042 T025 (T-OPS-01, T-MAP-01, T-ID-01, T-BLK-02, T-DCF-01, T-RP-04 in part; FR-009 to FR-013, FR-016, FR-018): CON-26 on its own,
// with a stand-in for the HTTPS client so each refusal can be shown to send nothing. The mock-backed checks are in
// tests/integration/reporting-connector-mock.test.ts. Records are made by the test to show a rule; seeded records are not used.
import { describe, expect, it } from "vitest";
import { createReportingConnector } from "../../connectors/reporting-tool";
import { REPORTING_OPERATIONS, type PushInput } from "../../connectors/reporting-tool/port";
import type { ReportingClient } from "../../connectors/reporting-tool/reporting-client";
import { BLOCKED_LOCATION_NOT_RECORDED, BLOCKED_NO_APPROVED_DATA_CLASS } from "../../connectors/shared/readiness";
import type { ExportableRecord, WiderResponse } from "../../connectors/shared/wider-backend";

const SIGNED_IN = { identity: { kind: "signed-in" as const, reference: "user-1" }, userToken: "test-only-token-not-a-secret", requestContext: { requestIdentifier: "6f1c1f0e-2d5a-4a53-9b0e-7a1f6d3c9a11" } };
const DATASET = "DS-UNIT-1";
const PUSH = "PUSH-UNIT-1";

let counter = 0;
const commitment = (fields: Record<string, unknown> = {}): ExportableRecord => {
  counter += 1;
  return { table: "commitment", record: { id: `5eed0000-0000-4000-8000-${String(counter).padStart(12, "0")}`, scope: "network", sensitivity: "general", title: "Synthetic commitment", status: "open", ...fields } };
};
const interaction = (): ExportableRecord => ({ table: "interaction", record: { id: "5eed0000-0000-4000-8000-0000000000ff", scope: "network", sensitivity: "general", subject: "Synthetic subject" } });
const reply = (status: number, body: unknown, headers: Record<string, string> = {}): WiderResponse => ({ kind: "reply", status, headers, body: typeof body === "string" ? body : JSON.stringify(body) });
const receipt = (rowCount: number) => reply(200, { datasetId: DATASET, pushId: PUSH, rowCount });
const statusReply = (reportId = "RPT-UNIT-1", status = "ready") => reply(200, { reportId, status, link: `https://127.0.0.1:3457/reports/${reportId}` });

/** A client that records what it was asked and answers from a list, so a test can show nothing was sent. */
function stubClient(answers: WiderResponse[] = []) {
  const calls: Array<{ operation: string; datasetId?: string; idempotencyKey?: string; requestIdentifier: string; userToken: string; body?: { pushId: string; rows: Array<Record<string, unknown>> } }> = [];
  const client: ReportingClient = {
    async pushRows(attempt, datasetId, body, idempotencyKey) {
      calls.push({ operation: "pushRows", datasetId, idempotencyKey, requestIdentifier: attempt.requestIdentifier, userToken: attempt.userToken, body: body as never });
      return answers.shift() ?? receipt(body.rows.length);
    },
    async readReportStatus(attempt) {
      calls.push({ operation: "readReportStatus", requestIdentifier: attempt.requestIdentifier, userToken: attempt.userToken });
      return answers.shift() ?? statusReply();
    },
  };
  return { client, calls };
}

function connectorWith(options: { catalogue?: { approvedDataClasses: string[]; processingLocation: "Australia" | undefined }; answers?: WiderResponse[]; dropped?: unknown[] } = {}) {
  const { client, calls } = stubClient(options.answers);
  const connector = createReportingConnector({
    variables: { CON26_MODE: "simulated" },
    catalogueRecordForTest: options.catalogue ?? { approvedDataClasses: ["general"], processingLocation: "Australia" },
    client,
    // These tests read what one answer means; the attempts, breaker and limiter are tested in wider-backends-limits.test.ts (T029).
    guard: { lowerLimits: { retryLimit: 0, backOffMilliseconds: 1 } },
    onDroppedField: (entry) => options.dropped?.push(entry),
  });
  return { connector, calls };
}
const input = (records: ExportableRecord[], overrides: Partial<PushInput> = {}): PushInput => ({
  datasetId: DATASET, pushId: PUSH, records, rules: { ringFencedScopes: ["retail-facing"], tablesWithUnreadableOpinion: [] }, beforeSend: async () => true, ...overrides,
});

describe("T-OPS-01 the operations are exactly pushRows, readReportStatus, health and capabilities", () => {
  it("lists them from capabilities() and the port constant", () => {
    const result = connectorWith().connector.capabilities();
    expect(result.status === "success" && result.value).toEqual(["pushRows", "readReportStatus", "health", "capabilities"]);
    expect([...REPORTING_OPERATIONS]).toEqual(["pushRows", "readReportStatus", "health", "capabilities"]);
  });

  it("health() makes no request: ok when ready, blocked when readiness is blocked", async () => {
    const ready = connectorWith();
    const health = await ready.connector.health(SIGNED_IN);
    expect(health.status === "success" && health.value).toEqual({ status: "ok", mode: "simulated" });
    const blocked = connectorWith({ catalogue: { approvedDataClasses: [], processingLocation: "Australia" } });
    const blockedHealth = await blocked.connector.health(SIGNED_IN);
    expect(blockedHealth.status === "success" && blockedHealth.value.status).toBe("blocked");
    expect(ready.calls.length + blocked.calls.length).toBe(0);
  });
});

describe("T-ID-01 and T-BLK-02 who is asking, and a blocked connector", () => {
  it("answers unauthorised and sends nothing for a service identity or no token", async () => {
    const { connector, calls } = connectorWith();
    const service = await connector.pushRows({ ...SIGNED_IN, identity: { kind: "service", reference: "svc" } }, input([commitment()]));
    const none = await connector.readReportStatus({ identity: SIGNED_IN.identity, requestContext: SIGNED_IN.requestContext }, "RPT-UNIT-1");
    expect([service, none].map((result) => result.status === "failure" && result.error.category)).toEqual(["unauthorised", "unauthorised"]);
    expect(calls).toHaveLength(0);
  });

  it("is not_allowed with OI-01 or NFR-ARC-02 before anything else, and sends nothing", async () => {
    const noClass = connectorWith({ catalogue: { approvedDataClasses: [], processingLocation: "Australia" } });
    const noPlace = connectorWith({ catalogue: { approvedDataClasses: ["general"], processingLocation: undefined } });
    const a = await noClass.connector.pushRows({ identity: SIGNED_IN.identity, requestContext: SIGNED_IN.requestContext }, input([commitment()]));
    const b = await noPlace.connector.readReportStatus(SIGNED_IN, "RPT-UNIT-1");
    expect(a.status === "failure" && [a.error.category, a.error.ruleId]).toEqual(["not_allowed", "OI-01"]);
    expect(b.status === "failure" && [b.error.category, b.error.ruleId]).toEqual(["not_allowed", "NFR-ARC-02"]);
    expect(noClass.connector.readiness().reasonText).toBe(BLOCKED_NO_APPROVED_DATA_CLASS);
    expect(noPlace.connector.readiness().reasonText).toBe(BLOCKED_LOCATION_NOT_RECORDED);
    expect(noClass.calls.length + noPlace.calls.length).toBe(0);
  });

  it("passes the person's own token and request id to the client, and the pushId as the idempotency key", async () => {
    const { connector, calls } = connectorWith();
    await connector.pushRows(SIGNED_IN, input([commitment()]));
    expect(calls[0]).toMatchObject({ userToken: SIGNED_IN.userToken, requestIdentifier: SIGNED_IN.requestContext.requestIdentifier, datasetId: DATASET, idempotencyKey: PUSH });
  });
});

describe("input is checked against the contract before any request", () => {
  const cases: Array<[string, Partial<PushInput>, string]> = [
    ["a datasetId outside the pattern", { datasetId: "ds-lower" }, "datasetId"],
    ["a pushId outside the pattern", { pushId: "no-prefix" }, "pushId"],
    ["records that are not a list", { records: "x" as never }, "records"],
    ["no beforeSend", { beforeSend: undefined as never }, "beforeSend"],
  ];
  for (const [label, overrides, fieldName] of cases) {
    it(`${label} gives bad_data naming ${fieldName}, and the client sees no call`, async () => {
      const { connector, calls } = connectorWith();
      const result = await connector.pushRows(SIGNED_IN, input([commitment()], overrides));
      expect(result.status === "failure" && [result.error.category, result.error.fieldName]).toEqual(["bad_data", fieldName]);
      expect(calls).toHaveLength(0);
    });
  }

  it("refuses a reportId outside the pattern with no call", async () => {
    const { connector, calls } = connectorWith();
    const result = await connector.readReportStatus(SIGNED_IN, "rpt-lower");
    expect(result.status === "failure" && [result.error.category, result.error.fieldName]).toEqual(["bad_data", "reportId"]);
    expect(calls).toHaveLength(0);
  });

  it("refuses more than 5,000 rows with LOAD-SIZE and sends nothing", async () => {
    const { connector, calls } = connectorWith();
    const many = Array.from({ length: 5001 }, (_, index) => ({ table: "commitment", record: { id: `5eed0000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`, scope: "network", sensitivity: "general", title: "T" } }));
    const result = await connector.pushRows(SIGNED_IN, input(many));
    expect(result.status === "failure" && [result.error.category, result.error.ruleId]).toEqual(["bad_data", "LOAD-SIZE"]);
    expect(calls).toHaveLength(0);
  });
});

describe("a push", () => {
  it("sends the mapped rows once, keyed by the pushId, and says how many it sent", async () => {
    const { connector, calls } = connectorWith({ answers: [receipt(2)] });
    const records = [commitment(), commitment()];
    const result = await connector.pushRows(SIGNED_IN, input(records));
    expect(result.status === "success" && [result.value.sentRowCount, result.value.datasetId, result.value.pushId]).toEqual([2, DATASET, PUSH]);
    expect(calls).toHaveLength(1);
    expect(calls[0].body?.rows.map((row) => row.rowId)).toEqual(records.map((record) => record.record.id));
  });

  it("leaves an interaction out as unsupported_table, and the rest is sent", async () => {
    const { connector, calls } = connectorWith({ answers: [receipt(1)] });
    const result = await connector.pushRows(SIGNED_IN, input([interaction(), commitment()]));
    expect(result.status === "success" && result.value.refusedRows).toEqual([{ sourceRecordId: "5eed0000-0000-4000-8000-0000000000ff", reason: "unsupported_table" }]);
    expect(calls[0].body?.rows).toHaveLength(1);
  });

  it("sends an empty snapshot when no record is left: it empties the dataset, and beforeSend still runs", async () => {
    const { connector, calls } = connectorWith({ answers: [receipt(0)] });
    let asked = 0;
    const result = await connector.pushRows(SIGNED_IN, input([], { beforeSend: async (rows) => { asked = rows.length + 1; return true; } }));
    expect(result.status === "success" && result.value.sentRowCount).toBe(0);
    expect(calls).toHaveLength(1);
    expect(calls[0].body?.rows).toEqual([]);
    expect(asked).toBe(1);
  });

  it("sends nothing and answers log_unavailable when beforeSend says the log could not be written", async () => {
    const { connector, calls } = connectorWith();
    const result = await connector.pushRows(SIGNED_IN, input([commitment()], { beforeSend: async () => false }));
    expect(result.status === "failure" && result.error.category).toBe("log_unavailable");
    expect(calls).toHaveLength(0);
  });

  it("names a dropped field by name and class and never its value (T-DCF-01)", async () => {
    const dropped: unknown[] = [];
    const { connector } = connectorWith({ answers: [receipt(1)], dropped });
    await connector.pushRows(SIGNED_IN, input([commitment({ description: "Synthetic sensitive text" })]));
    expect(dropped).toEqual([expect.objectContaining({ fieldName: "description", dataClass: "sensitive", requestIdentifier: SIGNED_IN.requestContext.requestIdentifier })]);
    expect(JSON.stringify(dropped)).not.toContain("Synthetic sensitive text");
  });
});

describe("what the target's answer means (FR-011)", () => {
  const status: Array<[number, string]> = [[401, "unauthorised"], [403, "forbidden"], [404, "not_found"], [429, "throttled"], [503, "unavailable"]];
  for (const [code, category] of status) {
    it(`${code} is ${category} for a push, with no vendor text returned`, async () => {
      const { connector } = connectorWith({ answers: [reply(code, { type: "urn:srih:mock:reporting:unavailable", title: "t", status: code, detail: "vendor words that must not travel" }, code === 429 ? { "retry-after": "3" } : {})] });
      const result = await connector.pushRows(SIGNED_IN, input([commitment()]));
      expect(result.status === "failure" && result.error.category).toBe(category);
      expect(JSON.stringify(result)).not.toContain("vendor words");
    });
  }

  it("a reply that does not fit the contract, or names another push or report, is bad_data and nothing of it is returned", async () => {
    const bad = [reply(200, "not json"), reply(200, { datasetId: DATASET, pushId: PUSH }), reply(200, { datasetId: "DS-OTHER", pushId: PUSH, rowCount: 1 }), reply(200, { datasetId: DATASET, pushId: PUSH, rowCount: 1, extra: "x" })];
    for (const answer of bad) {
      const { connector } = connectorWith({ answers: [answer] });
      const result = await connector.pushRows(SIGNED_IN, input([commitment()]));
      expect(result.status === "failure" && result.error.category).toBe("bad_data");
    }
    for (const answer of [reply(200, "{"), statusReply("RPT-OTHER"), reply(200, { reportId: "RPT-UNIT-1", status: "great", link: "https://127.0.0.1:3457/reports/RPT-UNIT-1" })]) {
      const { connector } = connectorWith({ answers: [answer] });
      const result = await connector.readReportStatus(SIGNED_IN, "RPT-UNIT-1");
      expect(result.status === "failure" && result.error.category).toBe("bad_data");
    }
  });

  it("reads a report's status and link when the reply fits", async () => {
    const { connector } = connectorWith({ answers: [statusReply("RPT-UNIT-1", "no_data")] });
    const result = await connector.readReportStatus(SIGNED_IN, "RPT-UNIT-1");
    expect(result.status === "success" && result.value).toEqual({ reportId: "RPT-UNIT-1", status: "no_data", link: "https://127.0.0.1:3457/reports/RPT-UNIT-1" });
  });
});
