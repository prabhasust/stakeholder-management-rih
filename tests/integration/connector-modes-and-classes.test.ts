// Conformance for every F-008 connector: modes, data classes, request identifier, processing location.
// TS-CONN-MODE, TS-CONN-DC, TS-CONN-RID, TS-CONN-LOC. Runs for each target in tests/support/conformance-targets.ts.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { conformanceTargets, targetFacts, type ConformanceTarget } from "../support/conformance-targets";
import {
  countLoggedRequests,
  quickLimits,
  readReceivedFields,
  readRequestLog,
  simulatedOptions,
  startRun,
  startServerFor,
} from "../support/conformance-harness";

describe("conformance registry (T039)", () => {
  it("names a sandbox only for the connector that has one (CON-12)", () => {
    const withSandbox = Object.values(targetFacts).filter((facts) => facts.hasSandbox).map((facts) => facts.catalogueId);
    expect(withSandbox).toEqual(["CON-12"]);
    for (const target of conformanceTargets) expect(target.name in targetFacts).toBe(true);
  });
});

describe.each(conformanceTargets)("$name connector and $mockBackend mock: modes and classes", (target: ConformanceTarget) => {
  let server: Awaited<ReturnType<typeof startServerFor>>;

  beforeAll(async () => {
    server = await startServerFor(target);
  });
  afterAll(async () => {
    await server.stop();
  });

  it("FR-024 SIM-MCK-08: live is refused in simulation", async () => {
    const run = await startRun(target, server.baseUrl);
    for (const environment of ["developer", "simulation"] as const) {
      expect(() => target.createConnector(simulatedOptions(run, { environment, mode: "live" }))).toThrow(/live mode is refused/i);
    }
  });

  it.runIf(targetFacts[target.name].hasSandbox)("FR-024 SIM-ENV-04: one setting moves simulated to sandbox", async () => {
    const run = await startRun(target, server.baseUrl);
    const simulated = target.createConnector(simulatedOptions(run));
    const sandbox = target.createConnector(simulatedOptions(run, { environment: "sandbox", mode: "sandbox" }));
    expect((await simulated.health()).mode).toBe("simulated");
    expect((await sandbox.health()).mode).toBe("sandbox");
  });

  it("FR-027 SIM-MCK-10: a field of a class the target may not receive is not sent, and the mock confirms it", async () => {
    const run = await startRun(target, server.baseUrl);
    const connector = target.createConnector(simulatedOptions(run));
    await connector.exerciseSample({ extraFields: { stakeholderWorkEmail: "synthetic.person@example.invalid" } });

    const received = await readReceivedFields(target, run);
    expect(received.map((field) => field.field)).not.toContain("stakeholderWorkEmail");
    expect(received.filter((field) => !field.approved)).toEqual([]);
  });

  it("NFR-INT-05 SIM-MCK-12: the request identifier appears in the mock's request log", async () => {
    const run = await startRun(target, server.baseUrl);
    const connector = target.createConnector(simulatedOptions(run));
    const requestIdentifier = randomUUID();
    await connector.exerciseSample({ requestIdentifier });

    const log = await readRequestLog(server.baseUrl, run);
    expect(log.map((entry) => entry.requestIdentifier)).toContain(requestIdentifier);
  });

  it("NFR-003 SIM-MCK-11: a processing location outside Australia cannot be enabled, and no call is made", async () => {
    const run = await startRun(target, server.baseUrl);
    const callsBefore = await countLoggedRequests(server.baseUrl, run);
    const elsewhere = { ...quickLimits, processingLocation: "New Zealand" };
    expect(() => target.createConnector(simulatedOptions(run, { limits: elsewhere }))).toThrow();
    expect(await countLoggedRequests(server.baseUrl, run)).toBe(callsBefore);
  });
});
