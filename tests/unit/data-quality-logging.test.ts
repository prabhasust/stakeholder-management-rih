// F-031 T113 (FR-016, FR-019, NFR-SEC-L01; threat model T-04; backend standard BE-19, security standard SC-27): what the data quality and digest doors log.
// - Every call to each of the 9 operations writes one line with the operation, the outcome and the request id (also the correlation id), whether the
//   door answers, refuses, is not built or throws.
// - No line holds a record name, steward name, field value, digest item, record id, query or body: a call full of canary words logs none of them.
// - The request id is written only when it is a plain identifier.
// The unreadable-inputs support alert of the notice job is BLOCKED by DEC-F031-01 with the job and is not built or tested.
// The other half of the task, "the correlation id reaches F-006's access log for refusals and restricted reads", is proved by the started-system tests
// tests/security/digest-access.test.ts (a restricted read writes an access log row with the request id) and tests/security/data-quality-page-roles.test.ts.
import { describe, expect, it } from "vitest";
import { dataQualityDoorServer } from "../../services/bff/src/api/data-quality-doors";
import { loggedDataQualityDoor } from "../../services/bff/src/api/data-quality-door-logging";
import type { DataQualityDoor, DataQualityDoorCall, DataQualityDoorServices, DataQualityOperation } from "../../services/bff/src/api/data-quality-door-call";
import { DATA_QUALITY_OPERATIONS } from "../../services/bff/src/api/data-quality-doors";

const CANARY = "Canary Steward Name Ministerial Briefing";
const REQUEST_ID = "1f0f0000-0000-4000-8000-0000000000b1";
const services = {} as DataQualityDoorServices;

const callFor = (operation: DataQualityOperation, requestId = REQUEST_ID): DataQualityDoorCall => ({
  claims: { oid: "synthetic-user", name: CANARY } as unknown as DataQualityDoorCall["claims"],
  requestId,
  route: { operation, recordType: "person", id: "5eed0002-0000-4000-8000-000000009301", list: "stale" },
  query: new URLSearchParams({ view: "mine" }),
  body: { steward: CANARY },
});

function collect() {
  const lines: string[] = [];
  return { lines, write: (line: string) => { lines.push(line); } };
}

describe("loggedDataQualityDoor", () => {
  it("writes the operation, the outcome and the request id once for a door that answers", async () => {
    const log = collect();
    await loggedDataQualityDoor("getWeeklyDigest", async () => ({ kind: "ok", body: { name: CANARY } }), log.write)(services, callFor("getWeeklyDigest"));
    expect(log.lines).toHaveLength(1);
    expect(JSON.parse(log.lines[0])).toEqual({ source: "data-quality-door", operation: "getWeeklyDigest", outcome: "ok", requestId: REQUEST_ID, correlationId: REQUEST_ID });
  });

  it("names the kind of problem for a refusal and says so for a door that is not built", async () => {
    const log = collect();
    await loggedDataQualityDoor("getRecordDataQuality", async () => ({ kind: "problem", problem: { kind: "not_found" } }), log.write)(services, callFor("getRecordDataQuality"));
    await loggedDataQualityDoor("listDataQualityItems", async () => ({ kind: "not_built" }), log.write)(services, callFor("listDataQualityItems"));
    expect(log.lines.map((line) => JSON.parse(line))).toMatchObject([
      { operation: "getRecordDataQuality", outcome: "problem", problem: "not_found", requestId: REQUEST_ID },
      { operation: "listDataQualityItems", outcome: "not_built", requestId: REQUEST_ID },
    ]);
  });

  it("writes a line for a door that throws, and lets the error go on", async () => {
    const log = collect();
    const door = loggedDataQualityDoor("assignSteward", async () => { throw new Error(`broke on ${CANARY}`); }, log.write);
    await expect(door(services, callFor("assignSteward"))).rejects.toThrow("broke");
    expect(log.lines).toHaveLength(1);
    expect(JSON.parse(log.lines[0])).toMatchObject({ operation: "assignSteward", outcome: "failed", requestId: REQUEST_ID });
  });

  it("holds no name, field value, digest item, record id, query or body in any line", async () => {
    const log = collect();
    const doors: DataQualityDoor[] = [
      async () => ({ kind: "ok", body: { steward: CANARY } }),
      async () => ({ kind: "problem", problem: { kind: "bad_request", field: CANARY } }),
      async () => { throw new Error(CANARY); },
    ];
    for (const door of doors) await loggedDataQualityDoor("assignSteward", door, log.write)(services, callFor("assignSteward")).catch(() => undefined);
    expect(log.lines).toHaveLength(3);
    for (const line of log.lines) {
      for (const secret of ["Canary", "synthetic-user", "5eed0002", "view=mine", "stale"]) expect(line, secret).not.toContain(secret);
    }
  });

  it("writes a request id that is not a plain identifier as `invalid`, so no free text gets in", async () => {
    const log = collect();
    await loggedDataQualityDoor("getDigestChoice", async () => ({ kind: "ok", body: {} }), log.write)(services, callFor("getDigestChoice", `${CANARY} with spaces`));
    expect(JSON.parse(log.lines[0])).toMatchObject({ requestId: "invalid", correlationId: "invalid" });
  });
});

describe("the data quality door server", () => {
  it("logs a call to each of the 9 operations the contract names, one line each", async () => {
    expect(DATA_QUALITY_OPERATIONS).toHaveLength(9);
    const log = collect();
    const everyDoor = Object.fromEntries(DATA_QUALITY_OPERATIONS.map((operation) => [operation, async () => ({ kind: "ok" as const, body: {} })]));
    const serve = dataQualityDoorServer(everyDoor, log.write);
    for (const operation of DATA_QUALITY_OPERATIONS) await serve(services, callFor(operation));
    expect(log.lines.map((line) => JSON.parse(line).operation)).toEqual([...DATA_QUALITY_OPERATIONS]);
  });

  it("logs an operation with no door as not built, and a call the contract refuses as a problem", async () => {
    const log = collect();
    await dataQualityDoorServer({}, log.write)(services, callFor("getDataQualitySummary"));
    await dataQualityDoorServer({}, log.write)(services, { ...callFor("getWeeklyDigest"), query: new URLSearchParams({ stray: CANARY }) });
    expect(log.lines.map((line) => JSON.parse(line))).toMatchObject([
      { operation: "getDataQualitySummary", outcome: "not_built" },
      { operation: "getWeeklyDigest", outcome: "problem", problem: "bad_request" },
    ]);
    for (const line of log.lines) expect(line).not.toContain("Canary");
  });
});
