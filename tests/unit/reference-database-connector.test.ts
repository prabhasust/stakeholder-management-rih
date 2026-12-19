// F-042 T021 (T-OPS-01, T-ID-01, T-DB-03, T-DB-06, T-DB-12, T-FLT-05, T-DCF-01, T-BLK-02; FR-005, FR-006, FR-007b, FR-012, FR-013,
// FR-016): CON-25 on its own, with a stand-in for the HTTPS client so each refusal can be shown to send nothing. The mock-backed
// checks are in tests/integration/reference-database-connector-mock.test.ts. Rows here are made by the test to show a rule.
import { describe, expect, it } from "vitest";
import { createReferenceDatabaseConnector } from "../../connectors/reference-database";
import type { DatabaseClient } from "../../connectors/reference-database/database-client";
import { REFERENCE_DATABASE_OPERATIONS } from "../../connectors/reference-database/port";
import { BLOCKED_LOCATION_NOT_RECORDED, BLOCKED_NO_APPROVED_DATA_CLASS } from "../../connectors/shared/readiness";
import type { WiderResponse } from "../../connectors/shared/wider-backend";

const SIGNED_IN = { identity: { kind: "signed-in" as const, reference: "user-1" }, userToken: "test-only-token-not-a-secret", requestContext: { requestIdentifier: "6f1c1f0e-2d5a-4a53-9b0e-7a1f6d3c9a11" } };
const row = (n: number, overrides: Record<string, unknown> = {}) => ({
  rowId: `PRJ-${String(n).padStart(3, "0")}`, table: "projects", name: `Synthetic project ${n}`, storyline: "C", scope: "network", sensitivity: "general", retired: false, locality: "Synthetic Town", ...overrides,
});
const reply = (status: number, body: unknown, headers: Record<string, string> = {}): WiderResponse => ({ kind: "reply", status, headers, body: typeof body === "string" ? body : JSON.stringify(body) });
const page = (rows: unknown[], nextCursor: string | null = null) => reply(200, { rows, nextCursor });

/** A client that records what it was asked and answers from a list, so a test can show nothing was sent. */
function stubClient(answers: WiderResponse[] = []) {
  const calls: Array<{ operation: string; table?: string; name?: string; after?: string; body?: unknown; userToken: string; requestIdentifier: string }> = [];
  const client: DatabaseClient = {
    async readReferencePage(attempt, table, after) {
      calls.push({ operation: "readReferencePage", table, after, userToken: attempt.userToken, requestIdentifier: attempt.requestIdentifier });
      return answers.shift() ?? page([]);
    },
    async runNamedQuery(attempt, name, body) {
      calls.push({ operation: "runNamedQuery", name, body, userToken: attempt.userToken, requestIdentifier: attempt.requestIdentifier });
      return answers.shift() ?? page([]);
    },
  };
  return { client, calls };
}

function connectorWith(options: { catalogue?: { approvedDataClasses: string[]; processingLocation: "Australia" | undefined }; answers?: WiderResponse[] } = {}) {
  const { client, calls } = stubClient(options.answers);
  const connector = createReferenceDatabaseConnector({
    variables: { CON25_MODE: "simulated" },
    catalogueRecordForTest: options.catalogue ?? { approvedDataClasses: ["general"], processingLocation: "Australia" },
    client,
    // These tests read what one answer means; the attempts, breaker and limiter are tested in wider-backends-limits.test.ts (T029).
    guard: { lowerLimits: { retryLimit: 0, backOffMilliseconds: 1 } },
  });
  return { connector, calls };
}

describe("T-OPS-01 the operations are exactly readReferencePage, runNamedQuery, health and capabilities", () => {
  it("lists them from capabilities() and the port constant", () => {
    const { connector } = connectorWith();
    const result = connector.capabilities();
    expect(result.status === "success" && result.value).toEqual(["readReferencePage", "runNamedQuery", "health", "capabilities"]);
    expect([...REFERENCE_DATABASE_OPERATIONS]).toEqual(["readReferencePage", "runNamedQuery", "health", "capabilities"]);
  });

  it("health() makes no request: ok when ready, blocked when readiness is blocked", async () => {
    const ready = connectorWith();
    const health = await ready.connector.health(SIGNED_IN);
    expect(health.status === "success" && health.value).toEqual({ status: "ok", mode: "simulated" });
    expect(ready.calls).toHaveLength(0);
    const blocked = connectorWith({ catalogue: { approvedDataClasses: [], processingLocation: "Australia" } });
    const blockedHealth = await blocked.connector.health(SIGNED_IN);
    expect(blockedHealth.status === "success" && blockedHealth.value.status).toBe("blocked");
    expect(blocked.calls).toHaveLength(0);
  });
});

describe("T-DB-06 the connector has no write operation", () => {
  it("has no public method that is not a read, a named query, health, capabilities or readiness", () => {
    const publicNames = Object.getOwnPropertyNames(Object.getPrototypeOf(createReferenceDatabaseConnector({ variables: { CON25_MODE: "simulated" }, catalogueRecordForTest: { approvedDataClasses: ["general"], processingLocation: "Australia" } })))
      .filter((name) => name !== "constructor" && !/^(refusal|problem|attempt|failure|finish|report|checked)/.test(name));
    expect(publicNames.sort()).toEqual(["capabilities", "health", "readReferencePage", "readiness", "runNamedQuery"]);
  });

  it("sends only a table read or a named query, and nothing else, for a run of valid calls", async () => {
    const { connector, calls } = connectorWith({ answers: [page([row(1)]), page([row(2)])] });
    await connector.readReferencePage(SIGNED_IN, { table: "projects" });
    await connector.runNamedQuery(SIGNED_IN, { name: "projects-by-storyline", parameters: { storyline: "C", includeRetired: true } });
    expect(calls.map((call) => call.operation)).toEqual(["readReferencePage", "runNamedQuery"]);
  });
});

describe("T-ID-01 who is asking", () => {
  it("answers unauthorised and sends nothing for a service identity or no token", async () => {
    const { connector, calls } = connectorWith();
    const service = await connector.readReferencePage({ ...SIGNED_IN, identity: { kind: "service", reference: "svc" } }, { table: "projects" });
    const none = await connector.runNamedQuery({ identity: SIGNED_IN.identity, requestContext: SIGNED_IN.requestContext }, { name: "sites-for-project", parameters: { projectId: "PRJ-001" } });
    expect(service.status === "failure" && service.error.category).toBe("unauthorised");
    expect(none.status === "failure" && none.error.category).toBe("unauthorised");
    expect(calls).toHaveLength(0);
  });

  it("passes the person's own token and request id to the client, unchanged", async () => {
    const { connector, calls } = connectorWith({ answers: [page([row(1)])] });
    await connector.readReferencePage(SIGNED_IN, { table: "projects" });
    expect(calls[0]).toMatchObject({ userToken: SIGNED_IN.userToken, requestIdentifier: SIGNED_IN.requestContext.requestIdentifier });
  });
});

describe("T-BLK-02 a blocked connector refuses before anything else and sends nothing", () => {
  it("gives not_allowed with OI-01 or NFR-ARC-02, even for a caller with no token", async () => {
    const noClass = connectorWith({ catalogue: { approvedDataClasses: [], processingLocation: "Australia" } });
    const noPlace = connectorWith({ catalogue: { approvedDataClasses: ["general"], processingLocation: undefined } });
    const a = await noClass.connector.readReferencePage({ identity: SIGNED_IN.identity, requestContext: SIGNED_IN.requestContext }, { table: "sites" });
    const b = await noPlace.connector.runNamedQuery(SIGNED_IN, { name: "sites-for-project", parameters: { projectId: "PRJ-001" } });
    expect(a.status === "failure" && [a.error.category, a.error.ruleId]).toEqual(["not_allowed", "OI-01"]);
    expect(b.status === "failure" && [b.error.category, b.error.ruleId]).toEqual(["not_allowed", "NFR-ARC-02"]);
    expect(noClass.connector.readiness().reasonText).toBe(BLOCKED_NO_APPROVED_DATA_CLASS);
    expect(noPlace.connector.readiness().reasonText).toBe(BLOCKED_LOCATION_NOT_RECORDED);
    expect(noClass.calls.length + noPlace.calls.length).toBe(0);
  });
});

describe("T-DB-03 free text, an unknown name and an undeclared parameter are refused before any request", () => {
  const cases: Array<[string, unknown, string]> = [
    ["free text sql", { name: "sites-for-project", parameters: { projectId: "PRJ-001" }, sql: "select 1" }, "sql"],
    ["an unknown name", { name: "all-people", parameters: {} }, "name"],
    ["an undeclared parameter", { name: "sites-for-project", parameters: { projectId: "PRJ-001", text: "x" } }, "text"],
    ["a wrong kind", { name: "projects-by-storyline", parameters: { storyline: "C", includeRetired: "yes" } }, "includeRetired"],
  ];
  for (const [label, request, fieldName] of cases) {
    it(`${label} gives bad_data naming ${fieldName}, and the client sees no call`, async () => {
      const { connector, calls } = connectorWith();
      const result = await connector.runNamedQuery(SIGNED_IN, request as never);
      expect(result.status === "failure" && [result.error.category, result.error.fieldName]).toEqual(["bad_data", fieldName]);
      expect(calls).toHaveLength(0);
    });
  }

  it("refuses a table other than projects and sites, and a malformed cursor, with no call", async () => {
    const { connector, calls } = connectorWith();
    const table = await connector.readReferencePage(SIGNED_IN, { table: "people" as never });
    const cursor = await connector.readReferencePage(SIGNED_IN, { table: "sites", after: "has space" });
    expect(table.status === "failure" && [table.error.category, table.error.fieldName]).toEqual(["bad_data", "table"]);
    expect(cursor.status === "failure" && [cursor.error.category, cursor.error.fieldName]).toEqual(["bad_data", "after"]);
    expect(calls).toHaveLength(0);
  });

  it("sends a valid query with queryName equal to the path name", async () => {
    const { connector, calls } = connectorWith({ answers: [page([])] });
    await connector.runNamedQuery(SIGNED_IN, { name: "sites-for-project", parameters: { projectId: "PRJ-007" }, after: "cur-1" });
    expect(calls[0]).toMatchObject({ name: "sites-for-project", body: { queryName: "sites-for-project", projectId: "PRJ-007", after: "cur-1" } });
  });
});

describe("T-DB-12 a cursor the target does not know", () => {
  it("gives bad_data with ruleId CURSOR-UNKNOWN for a 400 whose type is cursor_unknown, and no rows", async () => {
    const problem = reply(400, { type: "urn:srih:mock:database:cursor_unknown", title: "Bad request", status: 400, detail: "The cursor was not issued." });
    const { connector } = connectorWith({ answers: [problem] });
    const result = await connector.readReferencePage(SIGNED_IN, { table: "sites", after: "cur-gone" });
    expect(result.status === "failure" && [result.error.category, result.error.ruleId]).toEqual(["bad_data", "CURSOR-UNKNOWN"]);
  });

  it("gives bad_data without that rule id for any other 400", async () => {
    const { connector } = connectorWith({ answers: [reply(400, { type: "urn:srih:mock:database:bad_request", title: "Bad request", status: 400, detail: "x" })] });
    const result = await connector.readReferencePage(SIGNED_IN, { table: "sites" });
    expect(result.status === "failure" && [result.error.category, result.error.ruleId]).toEqual(["bad_data", undefined]);
  });
});

describe("what the target's status means (FR-011)", () => {
  const status: Array<[number, string]> = [[401, "unauthorised"], [403, "forbidden"], [429, "throttled"], [503, "unavailable"], [500, "unavailable"]];
  for (const [code, category] of status) {
    it(`${code} is ${category}`, async () => {
      const { connector } = connectorWith({ answers: [reply(code, { type: "urn:srih:mock:database:unavailable", title: "t", status: code, detail: "vendor words that must not travel" }, code === 429 ? { "retry-after": "3" } : {})] });
      const result = await connector.readReferencePage(SIGNED_IN, { table: "projects" });
      expect(result.status === "failure" && result.error.category).toBe(category);
      expect(JSON.stringify(result)).not.toContain("vendor words");
    });
  }

  it("a timeout, a dropped connection and an oversized reply are timeout, unavailable and bad_data", async () => {
    const results = [];
    for (const answer of [{ kind: "timeout" }, { kind: "connection_failed" }, { kind: "too_large" }] as WiderResponse[]) {
      const { connector } = connectorWith({ answers: [answer] });
      const result = await connector.readReferencePage(SIGNED_IN, { table: "projects" });
      results.push(result.status === "failure" && result.error.category);
    }
    expect(results).toEqual(["timeout", "unavailable", "bad_data"]);
  });

  it("a reply that is not a page, or has more than 50 rows, is bad_data and returns no row", async () => {
    const tooMany = Array.from({ length: 51 }, (_, index) => row(index + 1));
    for (const answer of [reply(200, "not json"), reply(200, { rows: "x", nextCursor: null }), page(tooMany), reply(200, { rows: [], nextCursor: null, extra: 1 }), reply(202, { rows: [], nextCursor: null })]) {
      const { connector } = connectorWith({ answers: [answer] });
      const result = await connector.readReferencePage(SIGNED_IN, { table: "projects" });
      expect(result.status === "failure" && result.error.category).toBe("bad_data");
    }
  });
});

describe("T-DCF-01 a reply row holds only the fields of ReferenceRow, all general", () => {
  it("refuses a row that carries a field the contract does not declare, and returns nothing of it", async () => {
    const { connector } = connectorWith({ answers: [page([row(1, { contactName: "Synthetic Person" })])] });
    const result = await connector.readReferencePage(SIGNED_IN, { table: "projects" });
    expect(result.status === "failure" && result.error.category).toBe("bad_data");
    expect(JSON.stringify(result)).not.toContain("Synthetic Person");
  });

  it("returns the declared fields of each row and nothing more", async () => {
    const { connector } = connectorWith({ answers: [page([row(1), row(2, { storyline: "D", retired: true })], "cur-next")] });
    const result = await connector.readReferencePage(SIGNED_IN, { table: "projects" });
    expect(result.status).toBe("success");
    if (result.status !== "success") return;
    expect(result.value.nextCursor).toBe("cur-next");
    expect(Object.keys(result.value.rows[0]).sort()).toEqual(["locality", "name", "retired", "rowId", "scope", "sensitivity", "storyline", "table"]);
  });
});

describe("T-FLT-05 a row repeated on a page is dropped by rowId", () => {
  it("keeps the first of two rows with one rowId and says nothing else changed", async () => {
    const { connector } = connectorWith({ answers: [page([row(1), row(2), row(2)])] });
    const result = await connector.readReferencePage(SIGNED_IN, { table: "projects" });
    expect(result.status === "success" && result.value.rows.map((item) => item.rowId)).toEqual(["PRJ-001", "PRJ-002"]);
  });
});
