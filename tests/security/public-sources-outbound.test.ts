// T029: what the connectors send, and to whom, on every operation of both ports (FR-010, FR-014, FR-018, NFR-INT-08,
// SIM-MCK-12): T-DCF-01 (only declared names leave), T-RID-01 (one request id from connector to mock log),
// T-ADDR-01 (the address is a setting) and the request half of T-SRC-01 (nothing is sent for a refused source).
// The mock's own log is the witness: it keeps every parameter, header and body field name it receives.
// The CON-15 cases pass from T040, T043; the CON-16 case from T046.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SourceLogEntry } from "../../mocks/shared/public-source-http";
import {
  startPublicSources, type PublicSourcesHarness, type Source, type SourceRun,
  FEEDS_SERVICE_PERSONA_ID, daysFromT,
} from "../helpers/public-sources-harness";
import { connectFeeds, FEEDS_SOURCE_ID, OPERATIONS, type OperationUnderTest } from "../helpers/public-sources-connectors";
import type { ApprovedSource } from "../../connectors/public-sources/settings";

const DECLARED_PARAMETERS = ["org", "changedSince", "since", "status", "limit"];
const DECLARED_HEADERS = ["host", "connection", "authorization", "x-request-id", "accept"];
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

let harness: PublicSourcesHarness;
beforeAll(async () => { harness = await startPublicSources(); });
afterAll(async () => { await harness.close(); });

const logOf = (source: Source, run: SourceRun): SourceLogEntry[] =>
  (source === "feeds" ? harness.feedsMock : harness.portalMock).requestLog(run.runId);

/** The T-DCF-01 assertion: every name a request carried is in the declared set, and no body field was sent. */
function assertWithinDeclaredSet(entries: SourceLogEntry[]): void {
  for (const entry of entries) {
    const undeclared = [
      ...entry.parameterNames.filter((name) => !DECLARED_PARAMETERS.includes(name)),
      ...entry.headerNames.filter((name) => !DECLARED_HEADERS.includes(name)),
      ...entry.bodyFieldNames,
    ];
    if (undeclared.length > 0) throw new Error(`undeclared names in request ${entry.requestIdentifier}: ${undeclared.join(", ")}`);
  }
}

const ADDED_BY_THE_CALLER = { stakeholderName: "A Person", hubRecordId: "HUB-1" };

describe.each(OPERATIONS)("$name", (operation: OperationUnderTest) => {
  describe("T-DCF-01 only the declared names leave (FR-010, NFR-INT-08)", () => {
    it("fr_010 a caller adds stakeholderName and hubRecordId; the mock receives only declared names and the drop is logged by name", async () => {
      const run = harness.newRun(operation.source);
      const { result, connector } = await operation.call(harness, run, {}, { sourceId: sourceIdOf(operation), extraFields: ADDED_BY_THE_CALLER });
      expect(result.status).toBe("success");
      expect(logOf(operation.source, run)).toHaveLength(1);
      expect(() => assertWithinDeclaredSet(logOf(operation.source, run))).not.toThrow();
      expect(connector.diagnostics[0].omittedFieldNames.sort()).toEqual(["hubRecordId", "stakeholderName"]);
    });

    it("fr_010 the same assertion fails on a hand-made request with an undeclared header and an undeclared parameter", async () => {
      const run = harness.newRun("feeds");
      const token = run.token(FEEDS_SERVICE_PERSONA_ID);
      await harness.call(run, "GET", "/policy/consultations?status=open&stakeholderName=x", token, { headers: { "x-hub-record": "1" } });
      expect(() => assertWithinDeclaredSet(logOf("feeds", run))).toThrow(/stakeholderName/);
      expect(() => assertWithinDeclaredSet(logOf("feeds", run))).toThrow(/x-hub-record/);
    });
  });

  describe("T-RID-01 one request id from the connector to the mock log (FR-018)", () => {
    it("fr_018 the diagnostic and the mock log hold the same UUID v4", async () => {
      const run = harness.newRun(operation.source);
      const { result, connector } = await operation.call(harness, run);
      expect(result.status).toBe("success");
      const [entry] = logOf(operation.source, run);
      expect(entry.requestIdentifier).toMatch(UUID_V4);
      expect(connector.diagnostics[0].requestIdentifier).toBe(entry.requestIdentifier);
    });

    it("fr_018 a request id that is not a UUID v4 is bad_data naming the field, and nothing is sent", async () => {
      const run = harness.newRun(operation.source);
      const context = { sourceId: sourceIdOf(operation), requestContext: { requestIdentifier: "not-a-uuid" } };
      const { result, connector } = await operation.call(harness, run, {}, context);
      expect(result).toMatchObject({ status: "failure", error: { category: "bad_data", fieldName: "requestIdentifier" } });
      expect(logOf(operation.source, run)).toHaveLength(0);
      expect(connector.credentialAsks()).toBe(0);
    });
  });

  describe("T-SRC-01 nothing is sent for a source that is refused (FR-008, FR-014, FR-018)", () => {
    it("fr_008 a source that is not on the list is not_allowed source_not_approved, with no request and no credential asked for", async () => {
      const run = harness.newRun(operation.source);
      const { result, connector } = await operation.call(harness, run, {}, { sourceId: "SYS-099-unknown" });
      expect(result).toMatchObject({ status: "failure", error: { category: "not_allowed", ruleId: "source_not_approved" } });
      expect(logOf(operation.source, run)).toHaveLength(0);
      expect(connector.credentialAsks()).toBe(0);
    });

    it.each([
      ["a location that is not exactly Australia", { processingLocation: "Australia and Singapore" }],
      ["an address with user information that hides the host", { baseAddress: "http://127.0.0.1:80@other.example/" }],
      ["plain http to localhost", { baseAddress: "http://localhost:3448" }],
      ["plain http to another host", { baseAddress: "http://other.example/" }],
      ["https with a user name and password", { baseAddress: "https://user:pass@gov-sim.example/" }],
    ])("fr_014 %s is not_allowed connector_disabled, with no request and no credential asked for", async (_what, change) => {
      const run = harness.newRun(operation.source);
      const listed: ApprovedSource = { sourceId: sourceIdOf(operation), baseAddress: baseAddressOf(operation), processingLocation: "Australia", ...change };
      const { result, connector } = await operation.call(harness, run, { approvedSources: [listed] });
      expect(result).toMatchObject({ status: "failure", error: { category: "not_allowed", ruleId: "connector_disabled" } });
      expect(logOf(operation.source, run)).toHaveLength(0);
      expect(connector.credentialAsks()).toBe(0);
    });

    it("fr_014 live and sandbox are not_allowed connector_disabled, with no request", async () => {
      const run = harness.newRun(operation.source);
      const live = await operation.call(harness, run, { mode: "live" });
      const sandbox = await operation.call(harness, run, { mode: "sandbox" });
      expect(live.result).toMatchObject({ status: "failure", error: { category: "not_allowed", ruleId: "connector_disabled" } });
      expect(sandbox.result).toMatchObject({ status: "failure", error: { category: "not_allowed", ruleId: "connector_disabled" } });
      expect(logOf(operation.source, run)).toHaveLength(0);
    });
  });
});

describe("T-ADDR-01 the address is a setting, so a changed setting reads a second listener (FR-014)", () => {
  it("fr_014 a connector reads the second listener only after its settings are changed, with no code change", async () => {
    const second = await startPublicSources();
    try {
      const firstRun = harness.newRun("feeds");
      const secondRun = second.newRun("feeds");
      const unchanged = connectFeeds(harness, firstRun).port;
      const readDirectory = (port: typeof unchanged) => {
        const start = port.startPosition("directory", daysFromT(-30).toISOString(), "City and Environment Directorate");
        if (start.status !== "success") throw new Error("startPosition failed");
        return port.readDirectoryChanges({ sourceId: FEEDS_SOURCE_ID }, start.value);
      };

      await readDirectory(unchanged);
      expect(second.feedsMock.requestLog(secondRun.runId)).toHaveLength(0);

      const changedSettings = connectFeeds(second, secondRun).port;
      expect((await readDirectory(changedSettings)).status).toBe("success");
      expect(second.feedsMock.requestLog(secondRun.runId)).toHaveLength(1);
      expect(harness.feedsMock.requestLog(firstRun.runId)).toHaveLength(1);
    } finally {
      await second.close();
    }
  });
});

// The test sources' ids and addresses, by the operation's mock.
function sourceIdOf(operation: OperationUnderTest): string {
  return operation.source === "feeds" ? FEEDS_SOURCE_ID : "SYS-023-portal-mock";
}
function baseAddressOf(operation: OperationUnderTest): string {
  return operation.source === "feeds" ? harness.feedsUrl : harness.portalUrl;
}
