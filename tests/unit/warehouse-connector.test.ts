// F-042 T017 (T-OPS-01, T-WH-08, T-WH-12, T-ID-01, T-BLK-02; FR-001, FR-004, FR-013, FR-015, FR-018): CON-24 on its own, with a
// stand-in for the HTTPS client so each refusal can be shown to send nothing. The mock-backed checks are in
// tests/integration/warehouse-connector-mock.test.ts. Records are made by the test to show a rule; seeded records are not used.
import { describe, expect, it } from "vitest";
import { createWarehouseConnector, WarehouseConnector } from "../../connectors/data-warehouse";
import { WAREHOUSE_OPERATIONS, type WarehousePort } from "../../connectors/data-warehouse/port";
import type { WarehouseClient } from "../../connectors/data-warehouse/warehouse-client";
import { loadChecksum } from "../../connectors/shared/load-checksum";
import { BLOCKED_LOCATION_NOT_RECORDED, BLOCKED_NO_APPROVED_DATA_CLASS } from "../../connectors/shared/readiness";
import type { WiderResponse } from "../../connectors/shared/wider-backend";
import type { ExportableRecord } from "../../connectors/shared/wider-backend";

const SIGNED_IN = { identity: { kind: "signed-in" as const, reference: "user-1" }, userToken: "test-only-token-not-a-secret", requestContext: { requestIdentifier: "6f1c1f0e-2d5a-4a53-9b0e-7a1f6d3c9a11" } };
const LOAD_ID = "LOAD-UNIT-1";

let counter = 0;
const commitment = (fields: Record<string, unknown> = {}): ExportableRecord => {
  counter += 1;
  return { table: "commitment", record: { id: `5eed0000-0000-4000-8000-${String(counter).padStart(12, "0")}`, scope: "network", sensitivity: "general", title: "Synthetic commitment", status: "open", ...fields } };
};
const reply = (status: number, body: unknown, headers: Record<string, string> = {}): WiderResponse => ({ kind: "reply", status, headers, body: typeof body === "string" ? body : JSON.stringify(body) });

/** A client that records what it was asked and answers from a list, so a test can show nothing was sent. */
function stubClient(answers: WiderResponse[] = []) {
  const calls: Array<{ operation: string; idempotencyKey?: string; requestIdentifier: string; userToken: string; body?: unknown }> = [];
  const client: WarehouseClient = {
    async submitLoad(attempt, body, idempotencyKey) {
      calls.push({ operation: "submitLoad", idempotencyKey, requestIdentifier: attempt.requestIdentifier, userToken: attempt.userToken, body });
      return answers.shift() ?? reply(202, { loadId: body.loadId, status: "complete", rowCount: body.rows.length, checksum: loadChecksum(body.rows) });
    },
    async readLoadStatus(attempt, loadId) {
      calls.push({ operation: "readLoadStatus", requestIdentifier: attempt.requestIdentifier, userToken: attempt.userToken });
      return answers.shift() ?? reply(200, { loadId, status: "complete", rowCount: 0, checksum: loadChecksum([]) });
    },
  };
  return { client, calls };
}

function connectorWith(options: { catalogue?: { approvedDataClasses: string[]; processingLocation: "Australia" | undefined }; answers?: WiderResponse[] } = {}) {
  const { client, calls } = stubClient(options.answers);
  const connector = createWarehouseConnector({
    variables: { CON24_MODE: "simulated" },
    catalogueRecordForTest: options.catalogue ?? { approvedDataClasses: ["general"], processingLocation: "Australia" },
    client,
    // These tests read what one answer means; the attempts, breaker and limiter are tested in wider-backends-limits.test.ts (T029).
    guard: { lowerLimits: { retryLimit: 0, backOffMilliseconds: 1 } },
  });
  return { connector, calls };
}
const input = (records: ExportableRecord[], overrides: Partial<Parameters<WarehousePort["load"]>[1]> = {}) => ({
  loadId: LOAD_ID, loadTime: "2026-12-01T00:00:00.000Z", records, rules: { ringFencedScopes: ["retail-facing"], tablesWithUnreadableOpinion: [] }, beforeSend: async () => true, ...overrides,
});

describe("T-OPS-01 the operations are exactly load, readLoadStatus, health and capabilities", () => {
  it("lists them from capabilities() and the port constant", () => {
    const { connector } = connectorWith();
    const result = connector.capabilities();
    expect(result.status === "success" && result.value).toEqual(["load", "readLoadStatus", "health", "capabilities"]);
    expect([...WAREHOUSE_OPERATIONS]).toEqual(["load", "readLoadStatus", "health", "capabilities"]);
  });

  it("health() makes no request: ok when ready, blocked when readiness is blocked", async () => {
    const ready = connectorWith();
    const health = await ready.connector.health(SIGNED_IN);
    expect(health.status === "success" && health.value).toEqual({ status: "ok", mode: "simulated" });
    const blocked = connectorWith({ catalogue: { approvedDataClasses: [], processingLocation: undefined } });
    const answer = await blocked.connector.health(SIGNED_IN);
    expect(answer.status === "success" && answer.value.status).toBe("blocked");
    expect(ready.calls).toHaveLength(0);
    expect(blocked.calls).toHaveLength(0);
  });

  it("readiness() is read from the catalogue record each time it is asked", () => {
    const { connector } = connectorWith({ catalogue: { approvedDataClasses: [], processingLocation: "Australia" } });
    expect(connector.readiness()).toEqual({ state: "blocked", ruleId: "OI-01", reasonText: BLOCKED_NO_APPROVED_DATA_CLASS });
  });
});

describe("T-WH-08 the port has no way to read rows back", () => {
  it("has only the four operations, and a type error for any other", () => {
    const names = Object.getOwnPropertyNames(WarehouseConnector.prototype).filter((name) => name !== "constructor" && !name.startsWith("#"));
    // Anything that could fetch rows back would be named for it; the only such names are the status read and the readiness.
    expect(names.filter((name) => /^(read|list|get|fetch|query|select|download|export)/i.test(name)).sort()).toEqual(["readLoadStatus", "readiness"]);
    for (const name of ["load", "readLoadStatus", "health", "capabilities", "readiness"]) expect(names).toContain(name);
    const { connector } = connectorWith();
    const port: WarehousePort = connector;
    // @ts-expect-error the port has no operation that reads rows
    void port.readRows;
    // @ts-expect-error nor one that lists loads
    void port.listLoads;
  });
});

describe("T-ID-01 the caller must be a signed-in person", () => {
  it("a service identity, or no token, is unauthorised and nothing is sent", async () => {
    const { connector, calls } = connectorWith();
    const service = await connector.load({ ...SIGNED_IN, identity: { kind: "service", reference: "svc" } }, input([commitment()]));
    const none = await connector.load({ identity: SIGNED_IN.identity, requestContext: SIGNED_IN.requestContext }, input([commitment()]));
    const statusAsService = await connector.readLoadStatus({ ...SIGNED_IN, identity: { kind: "service", reference: "svc" } }, LOAD_ID);
    for (const answer of [service, none, statusAsService]) expect(answer.status === "failure" && answer.error.category).toBe("unauthorised");
    expect(calls).toHaveLength(0);
  });
});

describe("T-BLK-02 and OI-01: a blocked connector sends nothing", () => {
  it("approved [general] with no location is not_allowed / NFR-ARC-02; no approved class is OI-01", async () => {
    const noLocation = connectorWith({ catalogue: { approvedDataClasses: ["general"], processingLocation: undefined } });
    const first = await noLocation.connector.load(SIGNED_IN, input([commitment()]));
    expect(first.status === "failure" && [first.error.category, first.error.ruleId]).toEqual(["not_allowed", "NFR-ARC-02"]);
    expect(noLocation.connector.readiness().reasonText).toBe(BLOCKED_LOCATION_NOT_RECORDED);
    const noClass = connectorWith({ catalogue: { approvedDataClasses: [], processingLocation: "Australia" } });
    const second = await noClass.connector.readLoadStatus(SIGNED_IN, LOAD_ID);
    expect(second.status === "failure" && [second.error.category, second.error.ruleId]).toEqual(["not_allowed", "OI-01"]);
    expect(noLocation.calls.length + noClass.calls.length).toBe(0);
  });

  it("readiness is judged before identity: a blocked connector refuses a service caller as not_allowed", async () => {
    const { connector } = connectorWith({ catalogue: { approvedDataClasses: [], processingLocation: undefined } });
    const answer = await connector.load({ ...SIGNED_IN, identity: { kind: "service", reference: "svc" } }, input([commitment()]));
    expect(answer.status === "failure" && answer.error.ruleId).toBe("OI-01");
  });
});

describe("input is checked against the contract before any row is looked at (bad_data names the field)", () => {
  it("refuses a loadId, a loadTime and a record list that break the contract", async () => {
    const { connector, calls } = connectorWith();
    const badId = await connector.load(SIGNED_IN, input([commitment()], { loadId: "not a load id" }));
    const badTime = await connector.load(SIGNED_IN, input([commitment()], { loadTime: "yesterday" }));
    const badStatusId = await connector.readLoadStatus(SIGNED_IN, "../etc");
    expect(badId.status === "failure" && [badId.error.category, badId.error.fieldName]).toEqual(["bad_data", "loadId"]);
    expect(badTime.status === "failure" && [badTime.error.category, badTime.error.fieldName]).toEqual(["bad_data", "loadTime"]);
    expect(badStatusId.status === "failure" && [badStatusId.error.category, badStatusId.error.fieldName]).toEqual(["bad_data", "loadId"]);
    expect(calls).toHaveLength(0);
  });
});

describe("T-WH-12 nothing to send, too much to send, and a log that cannot be written", () => {
  it("with every record refused: success with 0 rows, no request, beforeSend never called", async () => {
    const { connector, calls } = connectorWith();
    let called = false;
    const refused = commitment({ sensitivity: "restricted" });
    const answer = await connector.load(SIGNED_IN, input([refused], { beforeSend: async () => { called = true; return true; } }));
    expect(answer.status === "success" && answer.value).toMatchObject({ loadId: LOAD_ID, sentRowCount: 0, refusedRows: [{ sourceRecordId: refused.record.id, reason: "restricted_record" }] });
    expect(called).toBe(false);
    expect(calls).toHaveLength(0);
  });

  it("5,001 rows is bad_data / LOAD-SIZE with nothing sent and beforeSend not called; 5,000 is sent", async () => {
    const { connector, calls } = connectorWith();
    const records = Array.from({ length: 5001 }, () => commitment());
    let called = false;
    const tooMany = await connector.load(SIGNED_IN, input(records, { beforeSend: async () => { called = true; return true; } }));
    expect(tooMany.status === "failure" && [tooMany.error.category, tooMany.error.ruleId]).toEqual(["bad_data", "LOAD-SIZE"]);
    expect(called).toBe(false);
    expect(calls).toHaveLength(0);
    const exact = await connector.load(SIGNED_IN, input(records.slice(0, 5000)));
    expect(exact.status).toBe("success");
    expect(calls).toHaveLength(1);
  });

  it("beforeSend answering false is log_unavailable and nothing is sent", async () => {
    const { connector, calls } = connectorWith();
    const answer = await connector.load(SIGNED_IN, input([commitment()], { beforeSend: async () => false }));
    expect(answer.status === "failure" && answer.error.category).toBe("log_unavailable");
    expect(calls).toHaveLength(0);
  });

  it("beforeSend gets the table and id of each row that will be sent, once, before the request", async () => {
    const { connector, calls } = connectorWith();
    const kept = commitment();
    const left = commitment({ scope: "hub-wide" });
    const seen: unknown[] = [];
    await connector.load(SIGNED_IN, input([kept, left], { beforeSend: async (rows) => { seen.push({ rows, callsSoFar: calls.length }); return true; } }));
    expect(seen).toEqual([{ rows: [{ sourceTable: "commitment", sourceRecordId: kept.record.id }], callsSoFar: 0 }]);
  });
});

describe("what is sent, and what the target's answer means", () => {
  it("sends one POST with Idempotency-Key = loadId, the request id and the person's token, and returns the hub's checksum", async () => {
    const { connector, calls } = connectorWith();
    const one = commitment();
    const answer = await connector.load(SIGNED_IN, input([one]));
    expect(calls[0]).toMatchObject({ operation: "submitLoad", idempotencyKey: LOAD_ID, requestIdentifier: SIGNED_IN.requestContext.requestIdentifier, userToken: SIGNED_IN.userToken });
    const rows = (calls[0].body as { rows: Array<{ sourceRecordId: string }> }).rows;
    expect(rows).toHaveLength(1);
    expect(answer.status === "success" && answer.value).toEqual({ loadId: LOAD_ID, sentRowCount: 1, sentChecksum: loadChecksum(rows), refusedRows: [] });
  });

  it("maps the target's refusals to the shared categories", async () => {
    const cases: Array<[WiderResponse, string, number | undefined]> = [
      [reply(400, { type: "x" }), "bad_data", undefined],
      [reply(401, {}), "unauthorised", undefined],
      [reply(403, {}), "forbidden", undefined],
      [reply(429, {}, { "retry-after": "30" }), "throttled", 30_000],
      [reply(503, {}), "unavailable", undefined],
      [{ kind: "timeout" }, "timeout", undefined],
      [{ kind: "connection_failed" }, "unavailable", undefined],
    ];
    for (const [response, category, wait] of cases) {
      const { connector } = connectorWith({ answers: [response] });
      const answer = await connector.load(SIGNED_IN, input([commitment()]));
      expect(answer.status === "failure" && [answer.error.category, answer.error.retryAfterMilliseconds]).toEqual([category, wait]);
    }
  });

  it("a malformed accepted reply is bad_data, and nothing of it is passed on", async () => {
    for (const answer of [reply(202, "not json at all <html>"), reply(202, { loadId: LOAD_ID }), reply(202, { loadId: "LOAD-OTHER", status: "complete", rowCount: 1, checksum: "0".repeat(64) }), reply(202, { loadId: LOAD_ID, status: "complete", rowCount: 1, checksum: "0".repeat(64), extra: "x" })]) {
      const { connector } = connectorWith({ answers: [answer] });
      const result = await connector.load(SIGNED_IN, input([commitment()]));
      expect(result.status === "failure" && result.error.category).toBe("bad_data");
    }
  });

  it("readLoadStatus sends a GET and returns exactly the load status; a 404 is not_found; a malformed reply is bad_data", async () => {
    const status = { loadId: LOAD_ID, status: "complete", rowCount: 3, checksum: "a".repeat(64) };
    const found = connectorWith({ answers: [reply(200, status)] });
    const answer = await found.connector.readLoadStatus(SIGNED_IN, LOAD_ID);
    expect(answer.status === "success" && answer.value).toEqual(status);
    expect(found.calls[0]).toMatchObject({ operation: "readLoadStatus", requestIdentifier: SIGNED_IN.requestContext.requestIdentifier });
    const missing = await connectorWith({ answers: [reply(404, {})] }).connector.readLoadStatus(SIGNED_IN, LOAD_ID);
    expect(missing.status === "failure" && missing.error.category).toBe("not_found");
    const bad = await connectorWith({ answers: [reply(200, { ...status, rowCount: "3" })] }).connector.readLoadStatus(SIGNED_IN, LOAD_ID);
    expect(bad.status === "failure" && bad.error.category).toBe("bad_data");
  });

  it("each call gives one payload-free diagnostic with the request id and the omitted field names", async () => {
    const diagnostics: Array<Record<string, unknown>> = [];
    const { client } = stubClient();
    const connector = createWarehouseConnector({ variables: { CON24_MODE: "simulated" }, catalogueRecordForTest: { approvedDataClasses: ["general"], processingLocation: "Australia" }, client, guard: { lowerLimits: { retryLimit: 0, backOffMilliseconds: 1 } }, onDiagnostic: (d) => diagnostics.push({ ...d }) });
    await connector.load(SIGNED_IN, input([commitment({ description: "Synthetic sensitive text" })]));
    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0]).toMatchObject({ target: "SYS-016", operation: "load", outcome: "success", requestIdentifier: SIGNED_IN.requestContext.requestIdentifier, omittedFieldNames: ["description"] });
    expect(JSON.stringify(diagnostics)).not.toContain("Synthetic sensitive text");
  });
});
