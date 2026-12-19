// F-042 T029 (T-FLT-01 to T-FLT-05; FR-011, FR-014, FR-016, FR-021, NFR-INT-03, NFR-AVL-11, SIM-CON-05, SIM-CON-08, SIM-MCK-05): the
// five fault modes of each mock, for each connector, over HTTPS. The rules themselves (waits, attempts, breaker, limiter) are tested
// on the shared guard in tests/unit/wider-backends-limits.test.ts; here each connector is shown to use them. Limits are lowered
// only where a test would otherwise wait for 8 seconds, and the mocks' slow mode is shortened to match. P10: the seeded rows of the
// duplicate cases come from the answer key and are counted through the T039 helper, which fails on 0.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ConnectorResult } from "../../connectors/shared/result";
import type { WiderGuardOptions } from "../../connectors/shared/wider-guard";
import { expectRanAtLeastOne, runAnswerKeyCases, type AnswerKeyCase } from "../helpers/answer-key-cases";
import { databaseConnectorFor } from "../helpers/database-connector-harness";
import { pushInput, reportingConnectorFor, reportRecordOf } from "../helpers/reporting-connector-harness";
import { contextFor, exportRecordOf, loadInput, warehouseConnectorFor } from "../helpers/wider-backend-harness";
import {
  callWider, seedRecordsOf, startDatabaseMock, startReportingMock, startWarehouseMock, type StartedDatabaseMock, type StartedReportingMock, type StartedWarehouseMock, type WiderTarget,
} from "../helpers/wider-mock-harness";

interface KeyEntry { itemId: string; expectedConnectorResults: Array<string | { test: string; expected: string }> }
const answerKey = JSON.parse(readFileSync("data/synthetic/answer-key/answer-key.json", "utf8")) as KeyEntry[];
const resultOf = (itemId: string, test: string): string | undefined =>
  (answerKey.find((entry) => entry.itemId === itemId)?.expectedConnectorResults.find((result) => typeof result === "object" && result.test === test) as { expected: string } | undefined)?.expected;

const FAST: WiderGuardOptions = { lowerLimits: { backOffMilliseconds: 1 } };
const SLOW_DELAY = 600;
/** The mocks' slow mode is shortened to 600 ms, and an attempt to 150 ms, so a time-out takes milliseconds and not 8 seconds. */
const SHORT_ATTEMPT: WiderGuardOptions = { lowerLimits: { backOffMilliseconds: 1, attemptTimeoutMilliseconds: 150 } };

interface Started { manager: StartedWarehouseMock["manager"]; runId: string; target: WiderTarget; close(): Promise<void> }

/** One connector over its mock, with the cheapest read it has. */
interface Subject {
  name: string;
  start(): Promise<Started>;
  /** The operation the fault tests call. */
  read(started: Started, guard: WiderGuardOptions, callLimits?: { maxAttempts?: number; timeoutMilliseconds?: number }): Promise<ConnectorResult<unknown>>;
}

const subjects: Subject[] = [
  {
    name: "CON-24 warehouse",
    start: () => startWarehouseMock({ slowDelayMilliseconds: SLOW_DELAY }),
    read: (started, guard, limits) => warehouseConnectorFor(started as StartedWarehouseMock, { guard }).connector.readLoadStatus(contextFor(started.target), "LOAD-FAULT", limits),
  },
  {
    name: "CON-25 reference database",
    start: () => startDatabaseMock({ slowDelayMilliseconds: SLOW_DELAY }),
    read: (started, guard, limits) => databaseConnectorFor(started as StartedDatabaseMock, { guard }).connector.readReferencePage(contextFor(started.target), { table: "sites" }, limits),
  },
  {
    name: "CON-26 reporting tool",
    start: () => startReportingMock({ slowDelayMilliseconds: SLOW_DELAY }),
    read: (started, guard, limits) => reportingConnectorFor(started as StartedReportingMock, { guard }).connector.readReportStatus(contextFor(started.target), "RPT-EXEC-001", limits),
  },
];

const requestCount = async (started: Started): Promise<number> => ((await callWider(started.target, "GET", "/_srih/status")).json.requests as unknown[]).length;
const errorOf = (result: ConnectorResult<unknown>) => (result.status === "failure" ? result.error : undefined);

describe.each(subjects)("$name", (subject) => {
  let started: Started;
  beforeAll(async () => { started = await subject.start(); });
  afterAll(async () => { await started.close(); });
  const fault = (mode: string) => started.manager.setFault(started.runId, mode as never);
  const clear = () => fault("none");

  it("T-FLT-01 throttled: the caller gets throttled with the retry time, never success, and is not told to wait past the budget", async () => {
    fault("throttled");
    try {
      const before = await requestCount(started);
      const result = await subject.read(started, FAST);
      expect(errorOf(result)).toMatchObject({ category: "throttled", retryable: true });
      expect(errorOf(result)?.retryAfterMilliseconds).toBeGreaterThan(0);
      // The mock's Retry-After is longer than the call budget, so the connector answers at once rather than wait and time out.
      expect((await requestCount(started)) - before).toBe(1);
    } finally { clear(); }
  });

  it("T-FLT-02 slow: an attempt that takes longer than its limit is a timeout, after the approved number of attempts", async () => {
    fault("slow");
    try {
      const result = await subject.read(started, SHORT_ATTEMPT);
      expect(errorOf(result)?.category).toBe("timeout");
      expect(result.retryCount).toBe(2);
    } finally { clear(); }
  });

  it("T-FLT-02 slow: with maxAttempts 1 and 1,000 ms exactly one request is sent and given up at the limit", async () => {
    // The slow requests of the test before are still being answered; the mock logs each one after its slow answer.
    await new Promise((resolve) => setTimeout(resolve, SLOW_DELAY + 200));
    started.manager.setFault(started.runId, "slow" as never);
    try {
      const before = await requestCount(started);
      const startedAt = Date.now();
      const result = await subject.read(started, { lowerLimits: { backOffMilliseconds: 1 } }, { maxAttempts: 1, timeoutMilliseconds: 150 });
      expect(Date.now() - startedAt).toBeLessThan(SLOW_DELAY);
      expect(errorOf(result)?.category).toBe("timeout");
      expect(result.retryCount).toBe(0);
      // The mock logs a request once it has answered, so look after its slow answer is over.
      await new Promise((resolve) => setTimeout(resolve, SLOW_DELAY + 200));
      expect((await requestCount(started)) - before).toBe(1);
    } finally { clear(); }
  });

  it("T-FLT-03 down: the 5th failed call carries BREAKER-OPENED, the next is unavailable with BREAKER-OPEN and sends no request", async () => {
    fault("down");
    try {
      const guard: WiderGuardOptions = { lowerLimits: { backOffMilliseconds: 1, retryLimit: 0 } };
      // One connector for all six calls: the breaker belongs to the connector.
      const results: ConnectorResult<unknown>[] = [];
      const call = await oneConnectorReads(subject, started, guard);
      for (let n = 0; n < 5; n += 1) results.push(await call());
      expect(results.map((result) => errorOf(result)?.ruleId)).toEqual([undefined, undefined, undefined, undefined, "BREAKER-OPENED"]);
      const before = await requestCount(started);
      const refused = await call();
      expect(errorOf(refused)).toMatchObject({ category: "unavailable", ruleId: "BREAKER-OPEN" });
      expect(await requestCount(started)).toBe(before);
    } finally { clear(); }
  });

  it("T-FLT-04 bad_data: the answer is bad_data and nothing of the malformed body is passed on", async () => {
    fault("bad_data");
    try {
      const result = await subject.read(started, FAST);
      expect(errorOf(result)?.category).toBe("bad_data");
      expect(JSON.stringify(result)).not.toMatch(/unfinished|<html/i);
    } finally { clear(); }
  });
});

/** A reader that reuses one connector, so its breaker and limiter hold across calls. */
async function oneConnectorReads(subject: Subject, started: Started, guard: WiderGuardOptions): Promise<() => Promise<ConnectorResult<unknown>>> {
  const context = contextFor(started.target);
  if (subject.name.startsWith("CON-24")) { const { connector } = warehouseConnectorFor(started as StartedWarehouseMock, { guard }); return () => connector.readLoadStatus(context, "LOAD-FAULT"); }
  if (subject.name.startsWith("CON-25")) { const { connector } = databaseConnectorFor(started as StartedDatabaseMock, { guard }); return () => connector.readReferencePage(context, { table: "sites" }); }
  const { connector } = reportingConnectorFor(started as StartedReportingMock, { guard });
  return () => connector.readReportStatus(context, "RPT-EXEC-001");
}

describe("T-FLT-05 duplicate: a repeated row is held once", () => {
  it("CON-24: a load holds one row per source record and reconciles", async () => {
    const m = await startWarehouseMock();
    try {
      m.mock.setRunSettings(m.runId, { approvedDataClasses: ["general"] });
      const test = "CT-WH-LOAD-EXEC-SENSITIVE";
      const given = seedRecordsOf("sys-016").filter((item) => resultOf(item.itemId, test) === "loaded").slice(0, 4);
      expectRanAtLeastOne(runAnswerKeyCases(given.map((item): AnswerKeyCase<string> => ({ name: item.itemId, expected: "loaded" })), () => undefined));
      m.manager.setFault(m.runId, "duplicate" as never);
      const { connector } = warehouseConnectorFor(m, { guard: FAST });
      const { input } = loadInput(given.map(exportRecordOf), { loadId: "LOAD-DUP", rules: { ringFencedScopes: ["retail-facing"], tablesWithUnreadableOpinion: ["interaction" as const] } });
      const loaded = await connector.load(contextFor(m.target), input);
      expect(loaded.status, JSON.stringify(loaded)).toBe("success");
      m.manager.setFault(m.runId, "none" as never);
      const held = [...(m.mock.stateOf(m.runId)?.loads.get("LOAD-DUP")?.rows.values() ?? [])];
      expect(new Set(held.map((row) => row.sourceRecordId)).size).toBe(held.length);
      const status = await connector.readLoadStatus(contextFor(m.target), "LOAD-DUP");
      expect(status.status === "success" && status.value.rowCount).toBe(held.length);
      expect(loaded.status === "success" && loaded.value.sentRowCount).toBe(held.length);
    } finally { await m.close(); }
  });

  it("CON-25: a page lists each row once", async () => {
    const m = await startDatabaseMock();
    try {
      const { connector } = databaseConnectorFor(m, { guard: FAST });
      m.manager.setFault(m.runId, "duplicate" as never);
      const page = await connector.readReferencePage(contextFor(m.target), { table: "sites" });
      expect(page.status, JSON.stringify(page)).toBe("success");
      if (page.status !== "success") return;
      const ids = page.value.rows.map((row) => row.rowId);
      expect(ids.length).toBeGreaterThan(0);
      expect(new Set(ids).size).toBe(ids.length);
    } finally { await m.close(); }
  });

  it("CON-26: a dataset holds one row per report row", async () => {
    const m = await startReportingMock();
    try {
      m.mock.setRunSettings(m.runId, { approvedDataClasses: ["general"] });
      const test = "CT-RP-PUSH-EXEC-SENSITIVE";
      const sendable = seedRecordsOf("sys-026").filter((item) => resultOf(item.itemId, test) === "sent").slice(0, 3);
      expectRanAtLeastOne(runAnswerKeyCases(sendable.map((item): AnswerKeyCase<string> => ({ name: item.itemId, expected: "sent" })), () => undefined));
      m.manager.setFault(m.runId, "duplicate" as never);
      const { connector } = reportingConnectorFor(m, { guard: FAST });
      const { input } = pushInput(sendable.map(reportRecordOf), { pushId: "PUSH-DUP" });
      const pushed = await connector.pushRows(contextFor(m.target), input);
      expect(pushed.status, JSON.stringify(pushed)).toBe("success");
      const state = m.mock.stateOf(m.runId)!;
      expect(state.rows.size).toBe(sendable.length);
      expect(state.lastDelivered).toBeGreaterThan(state.rows.size);
    } finally { await m.close(); }
  });
});
