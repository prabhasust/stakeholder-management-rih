// T038 (F-039 FR-008, FR-011, FR-014, FR-020, NFR-INT-03, NFR-AVL-11, SIM-CON-05, SIM-MCK-12): CON-21 against the portal
// site mock, under the test-only catalogue view, in each of the five fault modes: nothing lost, nothing twice, the limits
// held, the request id carried (T-FLT-06 to T-FLT-10, T-RID-02). Synthetic data only.
import { readFileSync } from "node:fs";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { createPowerPagesConnector } from "../../connectors/power-pages";
import type { HandedOnSubmissions } from "../../connectors/power-pages/port";
import { simulatedPortalSettings } from "../../connectors/power-pages/settings";
import { startPortalMockAlone, type RunningPortalMock } from "../helpers/f039-mock-harness";

const VIEW = { dataClasses: ["public", "general", "general-personal"], residency: "Australia" };
const submissions = (JSON.parse(readFileSync("data/synthetic/seeds/sys-019.json", "utf8")) as { records: Array<{ kind: string; mockSeedForm: { faultFixtureId?: string; srih_consultationsubmissionid: string } }> }).records
  .filter((record) => record.kind === "portal-submission" && record.mockSeedForm.faultFixtureId === undefined);
const everyId = submissions.map((record) => record.mockSeedForm.srih_consultationsubmissionid).sort();

let mock: RunningPortalMock;
beforeAll(async () => { mock = await startPortalMockAlone({ slowDelayMilliseconds: 1_500, retryAfterSeconds: 1 }); });
afterEach(() => { mock.manager.setFault(mock.runId, "none"); mock.mock.resetRun(mock.runId); });

const connectorWith = (overrides: Parameters<typeof simulatedPortalSettings>[0] = {}, lines: unknown[] = []) => createPowerPagesConnector(
  simulatedPortalSettings({ baseUrl: mock.url, trustedCertificatePem: mock.certificatePem, ...overrides }),
  { testOnlyCatalogueEntry: VIEW, tokenSource: async () => mock.readerToken(), diagnostics: (line) => lines.push(line) },
);
const context = (requestIdentifier = "6f1c2c2e-0c53-4d0b-9a60-1d0e9b1f2a77") => ({ requestContext: { requestIdentifier } });
function handedOnStore(): HandedOnSubmissions & { all(): string[] } {
  const held = new Set<string>();
  return { has: (id) => held.has(id), addAll: (more) => more.forEach((id) => held.add(id)), count: () => held.size, all: () => [...held].sort() };
}

describe("the first and second read under no fault", () => {
  it("hands on every submission once, then none on the second read", async () => {
    const connector = connectorWith();
    const store = handedOnStore();
    const first = await connector.readNewSubmissions(context(), store);
    const second = await connector.readNewSubmissions(context(), store);
    if (first.status !== "success" || second.status !== "success") throw new Error("expected success");
    expect(everyId.length).toBeGreaterThan(20);
    expect(first.value.handedOn.map((item) => String(item.submissionId)).sort()).toEqual(everyId);
    expect(second.value.handedOn).toEqual([]);
    expect(mock.mock.receivedCalls(mock.runId).every((call) => call.method === "GET")).toBe(true);
  });
});

describe("T-FLT-06 throttled: the next attempt waits at least Retry-After", () => {
  it("retries within the budget, waits each time, then reports throttled with nothing lost", async () => {
    mock.manager.setFault(mock.runId, "throttled");
    const store = handedOnStore();
    const startedAt = Date.now();
    const result = await connectorWith({ backOffMilliseconds: 10 }).readNewSubmissions(context(), store);
    expect(result).toMatchObject({ status: "failure", error: { category: "throttled", retryable: true }, retryCount: 2 });
    expect(Date.now() - startedAt).toBeGreaterThanOrEqual(2_000);
    expect(store.count()).toBe(0);
  }, 30_000);
});

describe("T-FLT-07 slow: time out at the attempt limit and the call limit", () => {
  it("gives timeout within the per-call budget, with nothing recorded", async () => {
    mock.manager.setFault(mock.runId, "slow");
    const store = handedOnStore();
    const startedAt = Date.now();
    const result = await connectorWith({ attemptTimeoutMilliseconds: 300, totalBudgetMilliseconds: 1_000, retryLimit: 2, backOffMilliseconds: 50 }).readNewSubmissions(context(), store);
    expect(result).toMatchObject({ status: "failure", error: { category: "timeout" } });
    expect(Date.now() - startedAt).toBeLessThan(1_000 + 300);
    expect(store.count()).toBe(0);
  });
});

describe("T-FLT-08 down: the breaker opens and leaves the site alone", () => {
  it("opens after the set number of failed calls, then answers unavailable with no call", async () => {
    mock.manager.setFault(mock.runId, "down");
    const connector = connectorWith({ retryLimit: 0, breakerFailures: 2, breakerOpenMilliseconds: 60_000 });
    const store = handedOnStore();
    for (let tries = 0; tries < 2; tries += 1) expect(await connector.readNewSubmissions(context(), store)).toMatchObject({ error: { category: "unavailable" } });
    expect(connector.circuitState()).toBe("open");
    const calls = mock.mock.receivedCalls(mock.runId).length;
    expect(await connector.readNewSubmissions(context(), store)).toMatchObject({ status: "failure", error: { category: "unavailable", ruleId: "breaker_open" } });
    expect(mock.mock.receivedCalls(mock.runId)).toHaveLength(calls);
  });
});

describe("T-FLT-09 bad data: reported, and the next read is processed", () => {
  it("gives bad_data for a malformed reply, hands on nothing, then everything once the fault is gone", async () => {
    const connector = connectorWith({ retryLimit: 0 });
    const store = handedOnStore();
    mock.manager.setFault(mock.runId, "bad_data");
    expect(await connector.readNewSubmissions(context(), store)).toMatchObject({ status: "failure", error: { category: "bad_data" } });
    expect(store.count()).toBe(0);
    mock.manager.setFault(mock.runId, "none");
    const later = await connector.readNewSubmissions(context(), store);
    if (later.status !== "success") throw new Error("expected success");
    expect(later.value.handedOn).toHaveLength(everyId.length);
  });
});

describe("T-FLT-10 duplicate: one submission is handed on once", () => {
  it("hands on every submission once and counts the repeat", async () => {
    mock.manager.setFault(mock.runId, "duplicate");
    const store = handedOnStore();
    const result = await connectorWith().readNewSubmissions(context(), store);
    if (result.status !== "success") throw new Error("expected success");
    expect(result.value.handedOn.map((item) => String(item.submissionId)).sort()).toEqual(everyId);
    expect(result.value.duplicatesSkipped).toBeGreaterThanOrEqual(1);
    expect(store.all()).toEqual(everyId);
  });
});

describe("T-RID-02 the request id reaches the diagnostic and the mock's log", () => {
  it("is the same in both, and the mock saw only the service client", async () => {
    const lines: Array<{ requestIdentifier?: string }> = [];
    const requestId = "0b6a1f74-65ef-4c0e-8a48-25b4b0a7f3d1";
    await connectorWith({}, lines).readNewSubmissions(context(requestId), handedOnStore());
    expect(lines.some((line) => line.requestIdentifier === requestId)).toBe(true);
    const calls = mock.mock.receivedCalls(mock.runId);
    expect(calls.length).toBeGreaterThan(0);
    expect(calls.every((call) => call.requestId === requestId)).toBe(true);
  });
});
