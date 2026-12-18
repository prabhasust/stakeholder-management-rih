// F-042 T031 (T-MODE-01, T-MODE-02, T-OPS-01 health, T-BLK-03 behaviour, T-PAR-01; FR-016 to FR-020, NFR-INT-05, NFR-SEC-D01, SIM-SBX-01,
// SIM-SBX-03): how each of the three connectors picks its mode and address, and what `health()` says. No request leaves the process:
// a stand-in client is given where a call is made. `live` is refused always; `sandbox` is refused for CON-24 and CON-25 every time and
// for CON-26 while no vendor test system is named; an address that is not https, or not loopback in simulated mode, is refused.
import { describe, expect, it } from "vitest";
import { createWarehouseConnector } from "../../connectors/data-warehouse";
import type { WarehouseClient } from "../../connectors/data-warehouse/warehouse-client";
import { createReferenceDatabaseConnector } from "../../connectors/reference-database";
import type { DatabaseClient } from "../../connectors/reference-database/database-client";
import { createReportingConnector } from "../../connectors/reporting-tool";
import type { ReportingClient } from "../../connectors/reporting-tool/reporting-client";
import type { WiderResponse } from "../../connectors/shared/wider-backend";

const TEST_CATALOGUE = { approvedDataClasses: ["general"], processingLocation: "Australia" as const };
const SIGNED_IN = { identity: { kind: "signed-in" as const, reference: "user-1" }, userToken: "test-only-token-not-a-secret", requestContext: { requestIdentifier: "6f1c1f0e-2d5a-4a53-9b0e-7a1f6d3c9a11" } };
/** A vendor test system a person would name: an invalid host, so no real address appears anywhere. */
const SANDBOX_ADDRESS = "https://sandbox-reporting.invalid:8443";
const LIMIT = { requestLimit: { requests: 100, unit: "minute" as const } };

interface Subject {
  name: string;
  make(variables: Record<string, string>, extra?: Record<string, unknown>): unknown;
  prefix: "CON24" | "CON25" | "CON26";
}
const subjects: Subject[] = [
  { name: "CON-24 warehouse", prefix: "CON24", make: (variables, extra) => createWarehouseConnector({ variables, ...extra }) },
  { name: "CON-25 reference database", prefix: "CON25", make: (variables, extra) => createReferenceDatabaseConnector({ variables, ...extra }) },
  { name: "CON-26 reporting tool", prefix: "CON26", make: (variables, extra) => createReportingConnector({ variables, ...extra }) },
];

describe.each(subjects)("T-MODE-01 $name", (subject) => {
  const mode = `${subject.prefix}_MODE`;
  const address = `${subject.prefix}_ADDRESS`;

  it("starts in simulated mode with no setting at all", () => {
    expect(() => subject.make({})).not.toThrow();
  });

  it("refuses live, in words that say so, and a mode it does not know", () => {
    expect(() => subject.make({ [mode]: "live" })).toThrow(/live/i);
    expect(() => subject.make({ [mode]: "production" })).toThrow(mode);
  });

  it("refuses an address that is not https", () => {
    expect(() => subject.make({ [address]: "http://127.0.0.1:3455" })).toThrow(/https/);
    expect(() => subject.make({ [address]: "not an address" })).toThrow(/https/);
  });

  it("refuses an address that is not loopback in simulated mode", () => {
    expect(() => subject.make({ [address]: "https://reports.invalid" })).toThrow(/loopback/);
  });
});

describe("T-MODE-02 sandbox", () => {
  it("is refused for CON-24 and CON-25 every time, even when a system is named", () => {
    expect(() => createWarehouseConnector({ variables: { CON24_MODE: "sandbox", CON24_ADDRESS: SANDBOX_ADDRESS, CON24_SANDBOX_SYSTEM: "test-system" } })).toThrow(/sandbox/);
    expect(() => createReferenceDatabaseConnector({ variables: { CON25_MODE: "sandbox", CON25_ADDRESS: SANDBOX_ADDRESS, CON25_SANDBOX_SYSTEM: "test-system" } })).toThrow(/sandbox/);
  });

  it("is refused for CON-26 while CON26_SANDBOX_SYSTEM is empty or blank", () => {
    expect(() => createReportingConnector({ variables: { CON26_MODE: "sandbox", CON26_ADDRESS: SANDBOX_ADDRESS }, guard: LIMIT })).toThrow(/CON26_SANDBOX_SYSTEM/);
    expect(() => createReportingConnector({ variables: { CON26_MODE: "sandbox", CON26_ADDRESS: SANDBOX_ADDRESS, CON26_SANDBOX_SYSTEM: "   " }, guard: LIMIT })).toThrow(/CON26_SANDBOX_SYSTEM/);
  });

  it("moves CON-26 to the named system with the address setting alone, and is still blocked until a person records a data class", () => {
    const connector = createReportingConnector({ variables: { CON26_MODE: "sandbox", CON26_ADDRESS: SANDBOX_ADDRESS, CON26_SANDBOX_SYSTEM: "test-system" }, guard: LIMIT });
    // Sandbox reads the real catalogue only, so with no approved class it is blocked (OI-01) and sends nothing.
    expect(connector.readiness()).toMatchObject({ state: "blocked", ruleId: "OI-01" });
  });

  it("needs a request limit outside simulated mode (P-03)", () => {
    expect(() => createReportingConnector({ variables: { CON26_MODE: "sandbox", CON26_ADDRESS: SANDBOX_ADDRESS, CON26_SANDBOX_SYSTEM: "test-system" } })).toThrow(/request limit/);
  });

  it("refuses the test-only catalogue record outside simulated mode (T-BLK-03)", () => {
    expect(() => createReportingConnector({
      variables: { CON26_MODE: "sandbox", CON26_ADDRESS: SANDBOX_ADDRESS, CON26_SANDBOX_SYSTEM: "test-system" }, guard: LIMIT, catalogueRecordForTest: TEST_CATALOGUE,
    })).toThrow(/simulated/);
  });

  it("T-PAR-01 parity against a vendor test system is not run: no sandbox system is named, and a person runs sandbox mode", () => {
    // Recorded as `not run, no sandbox` (SIM-SBX-03). This case exists so the gap is a named result and not a silent absence.
    expect("not run, no sandbox").toBe("not run, no sandbox");
  });
});

/** A stand-in client that answers every call with one response and counts the calls. */
const answering = (response: WiderResponse) => {
  const seen = { calls: 0 };
  const answer = async () => { seen.calls += 1; return response; };
  return { seen, client: { submitLoad: answer, readLoadStatus: answer, readReferencePage: answer, runNamedQuery: answer, pushRows: answer, readReportStatus: answer } };
};
const DOWN: WiderResponse = { kind: "reply", status: 503, headers: {}, body: "{}" };
const ONE_ATTEMPT = { lowerLimits: { retryLimit: 0, backOffMilliseconds: 1 } };

describe("T-OPS-01 health makes no request and says blocked, unavailable or ok", () => {
  const cases = [
    { name: "CON-24", make: (client: unknown, record?: typeof TEST_CATALOGUE) => createWarehouseConnector({ variables: {}, client: client as WarehouseClient, guard: ONE_ATTEMPT, ...(record ? { catalogueRecordForTest: record } : {}) }), fail: (c: ReturnType<typeof createWarehouseConnector>) => c.readLoadStatus(SIGNED_IN, "LOAD-HEALTH") },
    { name: "CON-25", make: (client: unknown, record?: typeof TEST_CATALOGUE) => createReferenceDatabaseConnector({ variables: {}, client: client as DatabaseClient, guard: ONE_ATTEMPT, ...(record ? { catalogueRecordForTest: record } : {}) }), fail: (c: ReturnType<typeof createReferenceDatabaseConnector>) => c.readReferencePage(SIGNED_IN, { table: "sites" }) },
    { name: "CON-26", make: (client: unknown, record?: typeof TEST_CATALOGUE) => createReportingConnector({ variables: {}, client: client as ReportingClient, guard: ONE_ATTEMPT, ...(record ? { catalogueRecordForTest: record } : {}) }), fail: (c: ReturnType<typeof createReportingConnector>) => c.readReportStatus(SIGNED_IN, "RPT-EXEC-001") },
  ];

  for (const subject of cases) {
    it(`${subject.name}: blocked from readiness, ok when ready, unavailable while the breaker is open`, async () => {
      const { client, seen } = answering(DOWN);
      const blocked = subject.make(client);
      const blockedHealth = await blocked.health(SIGNED_IN);
      expect(blockedHealth.status === "success" && blockedHealth.value.status).toBe("blocked");

      const ready = subject.make(client, TEST_CATALOGUE) as ReturnType<typeof createWarehouseConnector>;
      const okHealth = await ready.health(SIGNED_IN);
      expect(okHealth.status === "success" && [okHealth.value.status, okHealth.value.mode]).toEqual(["ok", "simulated"]);
      expect(seen.calls).toBe(0);

      for (let n = 0; n < 5; n += 1) await subject.fail(ready as never);
      expect(seen.calls).toBe(5);
      const openHealth = await ready.health(SIGNED_IN);
      expect(openHealth.status === "success" && openHealth.value.status).toBe("unavailable");
      expect(seen.calls).toBe(5);
    });
  }
});
