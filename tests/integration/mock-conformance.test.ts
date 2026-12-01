// Conformance for every F-008 mock: reset, request log, tokens, status page, received fields.
// TS-MOCK-02, TS-MOCK-04, TS-MOCK-05, TS-MOCK-07. Runs for each target in tests/support/conformance-targets.ts.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { conformanceTargets, targetFacts, type ConformanceTarget } from "../support/conformance-targets";
import {
  getFromMock,
  readReceivedFields,
  readRequestLog,
  readStatusPage,
  simulatedOptions,
  startRun,
  startServerFor,
} from "../support/conformance-harness";

// Shaped like a signed-in user's token from a real directory: three dot-separated parts, no MOCK-TOKEN- prefix.
const REAL_LOOKING_BEARER = "eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiJzeW50aGV0aWMtbm90LXJlYWwifQ.c3ludGhldGljLXNpZ25hdHVyZQ";

describe("conformance registry (T040)", () => {
  it("knows where each mock keeps its status page and received fields", () => {
    for (const facts of Object.values(targetFacts)) {
      expect(facts.statusPath.endsWith("/status")).toBe(true);
      expect(facts.receivedFieldsPath.endsWith("/received-fields")).toBe(true);
    }
    for (const target of conformanceTargets) expect(target.name in targetFacts).toBe(true);
  });
});

describe.each(conformanceTargets)("$mockBackend mock for $name: conformance", (target: ConformanceTarget) => {
  let server: Awaited<ReturnType<typeof startServerFor>>;

  beforeAll(async () => {
    server = await startServerFor(target);
  });
  afterAll(async () => {
    await server.stop();
  });

  async function resetMock(run: Awaited<ReturnType<typeof startRun>>): Promise<void> {
    const path = target.resetPath ? `${run.runAddress}${target.resetPath}` : `${server.baseUrl}/v1/mock-runs/${run.runId}/reset`;
    const response = await fetch(path, { method: "POST", headers: { authorization: `Bearer ${run.bearer}` } });
    expect(response.status).toBe(204);
  }

  it("FR-029 SIM-MCK-06: reset returns the mock to its starting state", async () => {
    const run = await startRun(target, server.baseUrl);
    const connector = target.createConnector(simulatedOptions(run));
    const starting = await target.readMockState(run);

    await connector.exerciseSample();
    expect(await target.readMockState(run)).not.toEqual(starting);

    await resetMock(run);
    expect(await target.readMockState(run)).toEqual(starting);
  });

  it("FR-029 SIM-MCK-06: the request log is readable and carries each call's request identifier", async () => {
    const run = await startRun(target, server.baseUrl);
    const connector = target.createConnector(simulatedOptions(run));
    await connector.exerciseSample();

    const log = await readRequestLog(server.baseUrl, run);
    expect(log.length).toBeGreaterThan(0);
    for (const entry of log) expect(entry.requestIdentifier).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("SIM-MCK-04 SIM-MCK-18 US4-12: a real-looking token is refused, and a mock token works only in its own run", async () => {
    const run = await startRun(target, server.baseUrl);
    const otherRun = await startRun(target, server.baseUrl);

    expect((await getFromMock(run, target.statusPath, REAL_LOOKING_BEARER)).status).toBe(401);
    expect((await getFromMock(run, target.statusPath, otherRun.bearer)).status).toBe(401);
    expect((await getFromMock(run, target.statusPath, run.bearer)).status).toBe(200);
  });

  it("FR-032 SIM-MCK-07 SIM-MCK-17: the status page names the mock, its version and the interface it copies", async () => {
    const run = await startRun(target, server.baseUrl);
    const status = await readStatusPage(target, run);
    expect(status.mock).toBe(target.mockBackend);
    expect(status.mockVersion).toMatch(/^\d+\.\d+\.\d+$/);
    expect(typeof status.copiesInterface === "string" && status.copiesInterface.length > 0).toBe(true);
  });

  it("SIM-MCK-10 NFR-INT-10: a field of an unapproved class arriving fails the test", async () => {
    const run = await startRun(target, server.baseUrl);
    const connector = target.createConnector(simulatedOptions(run));
    await connector.exerciseSample();

    const received = await readReceivedFields(target, run);
    expect(received.length).toBeGreaterThan(0);
    const unapproved = received.filter((field) => !field.approved).map((field) => `${field.field} (${field.dataClass})`);
    expect(unapproved).toEqual([]);
  });
});
