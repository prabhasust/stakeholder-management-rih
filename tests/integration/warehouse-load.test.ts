// F-042 T019 (T-WH-01, T-WH-04 to T-WH-06, T-WH-09, T-WH-11, T-RID-01; FR-001 to FR-004, FR-019, NFR-INT-03, NFR-INT-13,
// NFR-SEC-A11, FS-ACC-02, FS-ACC-08, NFR-AVL-11): a warehouse load through the started system, with the load gateway and CON-24
// built over the system's own records mock and warehouse mock. P10: every expected row, count and refusal comes from the answer
// key (export-expectations.json, answer-key.json); each test counts the cases it ran through the T039 helper and fails on 0.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { HeldRow } from "../../mocks/data-warehouse/store";
import { expectRanAtLeastOne, runAnswerKeyCases, type AnswerKeyCase } from "../helpers/answer-key-cases";
import { contentChecksumOfHeld, expectationsFor } from "../helpers/export-expectations";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { accessDependenciesOf, warehouseLoads } from "../helpers/started-wider-gateways";
import { createWarehouseLoadGateway } from "../../services/bff/src/exports/warehouse-load-gateway";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => {
  system = await startSystem({ write: () => undefined });
  system.wider.warehouse.mock.setRunSettings(system.wider.warehouse.runId, { approvedDataClasses: ["general"] });
}, 240_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => {
  system.records.reset();
  system.wider.warehouse.mock.resetRun(system.wider.warehouse.runId);
  system.wider.warehouse.mock.setRunSettings(system.wider.warehouse.runId, { approvedDataClasses: ["general"] });
});

const heldRows = (loadId: string): HeldRow[] => [...(system.wider.warehouse.mock.stateOf(system.wider.warehouse.runId)?.loads.get(loadId)?.rows.values() ?? [])];
const loadExpectation = (test: string, requester: string) => {
  const entry = expectationsFor(test).find((candidate) => candidate.kind === "load" && candidate.requester === requester);
  if (!entry) throw new Error(`The answer key has no ${test} entry for ${requester}.`);
  return entry;
};
const rowsByTable = (rows: HeldRow[]) => rows.reduce<Record<string, number>>((counts, row) => ({ ...counts, [row.sourceTable]: (counts[row.sourceTable] ?? 0) + 1 }), {});
const neverReceiveFlags = async () => (await system.wider.warehouse.requests()).flatMap((entry) => entry.flags as Array<{ flag: string }>).filter((flag) => flag.flag === "never-receive");

/** Runs one load as a requester and checks it against the answer key's entry for the test. */
async function loadAs(test: string, requester: string, loadId: string) {
  const { gateway, captured, userFor } = warehouseLoads(system);
  const expected = loadExpectation(test, requester);
  const answer = await gateway.forUser(userFor(requester), randomUUID()).runLoad({ loadId });
  expect(answer.status, JSON.stringify(answer)).toBe("success");
  if (answer.status !== "success") throw new Error("The load failed.");
  const held = heldRows(loadId);
  const cases: Array<AnswerKeyCase<string>> = (expected.sourceRecordIds ?? []).map((id) => ({ name: id, expected: "loaded" }));
  expectRanAtLeastOne(runAnswerKeyCases(cases, ({ name }) => { expect(held.some((row) => row.sourceRecordId === name), `${name} held`).toBe(true); }));
  expect(held).toHaveLength(expected.rowCount ?? -1);
  expect(answer.value.sentRowCount).toBe(expected.rowCount);
  expect(answer.value.notExportableCount).toBe(expected.notExportableCount);
  expect(rowsByTable(held)).toEqual(expected.rowsByTable);
  expect(contentChecksumOfHeld(held, system.simulationNow)).toBe(expected.contentChecksum);
  return { answer: answer.value, held, captured, expected };
}

describe("T-WH-01 CT-WH-LOAD-EXEC-SENSITIVE: an executive's load carries exactly the rows the answer key lists", () => {
  it("loads, reconciles, and the mock holds the key's rows with no row it must never receive", async () => {
    const { answer, held } = await loadAs("CT-WH-LOAD-EXEC-SENSITIVE", "exec-S", "LOAD-EXEC-S");
    expect(answer.reconciliation.outcome).toBe("reconciled");
    expect(held.every((row) => row.sensitivity !== "restricted" && row.scope === "network")).toBe(true);
    expect(await neverReceiveFlags()).toEqual([]);
    expect(answer.nextChangePoint).toBeDefined();
  });
});

describe("T-WH-09 CT-WH-LOAD-NETWORK-GENERAL: a Network engager's load has only Network General rows, with an interaction", () => {
  it("carries the key's rows, at least one of them an interaction", async () => {
    const { held } = await loadAs("CT-WH-LOAD-NETWORK-GENERAL", "net-G", "LOAD-NET-G");
    expect(held.filter((row) => row.sourceTable === "interaction").length).toBeGreaterThan(0);
    expect(held.every((row) => row.scope === "network" && row.sensitivity === "general")).toBe(true);
  });
});

describe("T-WH-04 reconciliation", () => {
  it("after a load is reconciled, and one warehouse.load.reconciliation line holds ids, counts and hashes only", async () => {
    const { answer, captured, held } = await loadAs("CT-WH-LOAD-EXEC-SENSITIVE", "exec-S", "LOAD-RECON");
    expect(answer.reconciliation.outcome).toBe("reconciled");
    const lines = captured.logs.filter((entry) => entry.event === "warehouse.load.reconciliation");
    expect(lines).toHaveLength(1);
    expect(Object.keys(lines[0]).sort()).toEqual(["event", "loadId", "outcome", "reportedChecksum", "reportedRowCount", "requestIdentifier", "sentChecksum", "sentRowCount"]);
    expect(lines[0]).toMatchObject({ loadId: "LOAD-RECON", outcome: "reconciled", sentRowCount: held.length, reportedRowCount: held.length });
    expect(captured.events).toEqual([]);
  });

  it.each(["extra_row", "changed_value"] as const)("with reconciliationFault %s the outcome is reconciliation_failed, with no next change point and one flow.failed", async (fault) => {
    system.wider.warehouse.mock.setRunSettings(system.wider.warehouse.runId, { reconciliationFault: fault });
    const { gateway, captured, userFor } = warehouseLoads(system);
    const answer = await gateway.forUser(userFor("exec-S"), randomUUID()).runLoad({ loadId: `LOAD-FAULT-${fault.replace("_", "-")}` });
    expect(answer.status === "success" && answer.value.reconciliation.outcome).toBe("reconciliation_failed");
    expect(answer.status === "success" && answer.value.nextChangePoint).toBeUndefined();
    expect(captured.events).toHaveLength(1);
    expect(captured.events[0]).toMatchObject({ type: "flow.failed", result: "failed" });
    expect(captured.events[0].detail).toBe("flowId=warehouse-load;step=reconcile");
  });
});

describe("T-WH-05 CT-WH-RERUN: the same loadId twice leaves one row per sourceRecordId", () => {
  it("holds the key's row count after both runs, with no duplicate", async () => {
    const first = await loadAs("CT-WH-RERUN", "exec-S", "LOAD-RERUN");
    const { gateway, userFor } = warehouseLoads(system);
    const second = await gateway.forUser(userFor("exec-S"), randomUUID()).runLoad({ loadId: "LOAD-RERUN" });
    expect(second.status === "success" && second.value.reconciliation.outcome).toBe("reconciled");
    const held = heldRows("LOAD-RERUN");
    expect(new Set(held.map((row) => row.sourceRecordId)).size).toBe(held.length);
    expect(held).toHaveLength(first.held.length);
  });
});

describe("T-WH-06 CT-WH-PARTWAY: a load that stops part way is never reported complete, and the re-run reconciles", () => {
  it("fails with unavailable at failAfterRows 10, then re-runs with 0 duplicates", async () => {
    const warehouse = system.wider.warehouse;
    warehouse.mock.setRunSettings(warehouse.runId, { failAfterRows: 10 });
    const { gateway, captured, userFor } = warehouseLoads(system);
    const failed = await gateway.forUser(userFor("exec-S"), randomUUID()).runLoad({ loadId: "LOAD-PARTWAY" });
    expect(failed.status === "failure" && failed.error.category).toBe("unavailable");
    expect(captured.logs.some((entry) => entry.outcome === "reconciled")).toBe(false);
    warehouse.mock.setRunSettings(warehouse.runId, { failAfterRows: undefined });
    const { answer } = await loadAs("CT-WH-PARTWAY", "exec-S", "LOAD-PARTWAY");
    expect(answer.reconciliation.outcome).toBe("reconciled");
    const held = heldRows("LOAD-PARTWAY");
    expect(new Set(held.map((row) => row.sourceRecordId)).size).toBe(held.length);
  });
});

describe("T-WH-11 the change feed and the reads that follow it", () => {
  /** The same records mock, with its change feed and reads changed as a store would in the moments a load takes. */
  function loadsWithStore(change: (store: ReturnType<ReturnType<typeof accessDependenciesOf>["gateway"]["forUser"]>) => Record<string, unknown>) {
    const base = accessDependenciesOf(system);
    const wrapped = { ...base, gateway: { ...base.gateway, forUser: (user: never, requestId: string) => ({ ...base.gateway.forUser(user, requestId), ...change(base.gateway.forUser(user, requestId)) }) } };
    const { connector, captured, userFor } = warehouseLoads(system);
    const gateway = createWarehouseLoadGateway({ access: wrapped as never, warehouse: connector, sendSecurityEvent: () => undefined, log: (entry) => captured.logs.push(entry) });
    return { gateway, userFor };
  }
  const ghost = "5eed0000-0000-4000-8000-00000000dead";
  const gone = "5eed0000-0000-4000-8000-00000000beef";

  it("counts a removed entry (no version) without reading or sending it, and an entry the store no longer gives as not readable", async () => {
    const { gateway, userFor } = loadsWithStore((store) => ({
      listChangesSince: async (table: "commitment", token?: string) => {
        const feed = await store.listChangesSince(table, token);
        return feed.status === "success" && table === "commitment"
          ? { ...feed, value: { ...feed.value, changed: [...feed.value.changed, { id: ghost, version: "" }, { id: gone, version: "9" }] } }
          : feed;
      },
    }));
    const answer = await gateway.forUser(userFor("exec-S"), randomUUID()).runLoad({ loadId: "LOAD-FEED" });
    expect(answer.status).toBe("success");
    if (answer.status !== "success") return;
    expect(answer.value.removedCount).toBe(1);
    expect(answer.value.notReadableCount).toBe(1);
    expect(heldRows("LOAD-FEED").map((row) => row.sourceRecordId)).not.toContain(ghost);
    expect(heldRows("LOAD-FEED").map((row) => row.sourceRecordId)).not.toContain(gone);
  });

  it("fails the whole load, with no next change point and nothing sent, when a record read fails for any other reason", async () => {
    const before = (await system.wider.warehouse.requests()).length;
    const { gateway, userFor } = loadsWithStore((store) => ({
      readRecord: async (...args: Parameters<typeof store.readRecord>) => {
        const read = await store.readRecord(...args);
        return read.status === "success" ? { ...read, status: "failure", error: { category: "unavailable", retryable: true } } : read;
      },
    }));
    const answer = await gateway.forUser(userFor("exec-S"), randomUUID()).runLoad({ loadId: "LOAD-READ-FAIL" });
    expect(answer.status === "failure" && answer.error.category).toBe("unavailable");
    expect((await system.wider.warehouse.requests()).length).toBe(before);
  });
});

describe("T-FLT-03 the warehouse is down", () => {
  it("opens the breaker on the 5th failed load, and exactly one flow.failed is sent", async () => {
    system.wider.warehouse.setFault("down");
    try {
      const { gateway, userFor, captured } = warehouseLoads(system, { guard: { lowerLimits: { retryLimit: 0, backOffMilliseconds: 1 } } });
      const person = gateway.forUser(userFor("exec-S"), randomUUID());
      const answers = [];
      for (let n = 1; n <= 6; n += 1) answers.push(await person.runLoad({ loadId: `LOAD-DOWN-${n}` }));
      expect(answers.map((answer) => answer.status === "failure" && answer.error.ruleId)).toEqual([undefined, undefined, undefined, undefined, "BREAKER-OPENED", "BREAKER-OPEN"]);
      expect(captured.events).toHaveLength(1);
      expect(captured.events[0].detail).toContain("flowId=warehouse-load");
    } finally {
      system.wider.warehouse.setFault("none");
    }
  });
});

describe("T-RID-01 one request identifier from the gateway to the mock", () => {
  it("is in the gateway log, the connector's diagnostic and the mock's request log", async () => {
    const requestIdentifier = randomUUID();
    const { gateway, captured, userFor } = warehouseLoads(system);
    await gateway.forUser(userFor("exec-S"), requestIdentifier).runLoad({ loadId: "LOAD-RID" });
    expect(captured.logs.some((entry) => entry.requestIdentifier === requestIdentifier)).toBe(true);
    expect(captured.diagnostics.some((diagnostic) => diagnostic.requestIdentifier === requestIdentifier && diagnostic.operation === "load")).toBe(true);
    const seen = (await system.wider.warehouse.requests()).some((entry) => entry.callerRequestIdentifier === requestIdentifier || JSON.stringify(entry).includes(requestIdentifier));
    expect(seen).toBe(true);
  });
});
