// F-042 T019 (T-WH-03(a), T-WH-07; FR-002, FR-004, FR-012, NFR-SEC-A11, NFR-SEC-D05, NFR-RF-01): what a load must never hand over,
// and where its values must never be left, through the started system. P10: expected refusals and rows come from the answer
// key, counted through the T039 helper; each test fails on 0 cases.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { expectRanAtLeastOne, runAnswerKeyCases, type AnswerKeyCase } from "../helpers/answer-key-cases";
import { expectationsFor } from "../helpers/export-expectations";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { warehouseLoads } from "../helpers/started-wider-gateways";
import { seedRecordsOf } from "../helpers/wider-mock-harness";

vi.setConfig({ testTimeout: 120_000 });

interface KeyEntry { itemId: string; expectedConnectorResults: Array<string | { test: string; expected: string; requester?: string }> }
const answerKey = JSON.parse(readFileSync("data/synthetic/answer-key/answer-key.json", "utf8")) as KeyEntry[];
const resultOf = (itemId: string, test: string, requester: string): string | undefined =>
  (answerKey.find((entry) => entry.itemId === itemId)?.expectedConnectorResults.find((result) => typeof result === "object" && result.test === test && result.requester === requester) as { expected: string } | undefined)?.expected;

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 240_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => {
  system.records.reset();
  system.wider.warehouse.mock.resetRun(system.wider.warehouse.runId);
  system.wider.warehouse.mock.setRunSettings(system.wider.warehouse.runId, { approvedDataClasses: ["general"] });
});

const heldRows = (loadId: string) => [...(system.wider.warehouse.mock.stateOf(system.wider.warehouse.runId)?.loads.get(loadId)?.rows.values() ?? [])];

describe("T-WH-03(a) CT-WH-LOAD-EXEC-RESTRICTED: restricted and ring-fenced records are refused, and the mock marks none", () => {
  it("as exec-R, names each never-received record as refused, sends the key's rows, and the mock flags 0 rows never-receive", async () => {
    const test = "CT-WH-LOAD-EXEC-RESTRICTED";
    const expected = expectationsFor(test).find((entry) => entry.kind === "load" && entry.requester === "exec-R");
    expect(expected, "the key has an exec-R entry (a run as exec-S does not count)").toBeDefined();
    const { gateway, userFor } = warehouseLoads(system);
    const answer = await gateway.forUser(userFor("exec-R"), randomUUID()).runLoad({ loadId: "LOAD-EXEC-R-SEC" });
    expect(answer.status, JSON.stringify(answer)).toBe("success");
    if (answer.status !== "success") return;

    const refused = new Map(answer.value.refusedRows.map((row) => [row.sourceRecordId, row.reason]));
    const items = seedRecordsOf("sys-016");
    const cases: Array<AnswerKeyCase<string>> = items.map((item) => ({ name: item.itemId, expected: resultOf(item.itemId, test, "exec-R") }));
    expectRanAtLeastOne(runAnswerKeyCases(cases, ({ name, expected: want }) => {
      const id = items.find((item) => item.itemId === name)!.realInterfaceForm.sourceRecordId as string;
      if (want === "never-received") expect(refused.has(id) || !heldRows("LOAD-EXEC-R-SEC").some((row) => row.sourceRecordId === id), `${name} not sent`).toBe(true);
      if (want === "loaded") expect(heldRows("LOAD-EXEC-R-SEC").some((row) => row.sourceRecordId === id), `${name} sent`).toBe(true);
    }));
    expect(heldRows("LOAD-EXEC-R-SEC")).toHaveLength(expected!.rowCount ?? -1);
    expect([...refused.values()].every((reason) => ["restricted_record", "ring_fenced_scope", "opinion_value", "opinion_unreadable", "unsupported_scope"].includes(reason))).toBe(true);
    const flags = (await system.wider.warehouse.requests()).flatMap((entry) => entry.flags as Array<{ flag: string }>);
    expect(flags.filter((flag) => flag.flag === "never-receive")).toEqual([]);
  });
});

describe("T-WH-07 the hub keeps no loaded value in a store, cache or log", () => {
  it("finds none of five loaded field values in the gateway log, diagnostics, dropped-field log, security events or access log", async () => {
    const { gateway, captured, userFor } = warehouseLoads(system);
    const answer = await gateway.forUser(userFor("exec-S"), randomUUID()).runLoad({ loadId: "LOAD-NO-KEEP" });
    expect(answer.status).toBe("success");
    const values = heldRows("LOAD-NO-KEEP").map((row) => row.fields.title).filter((title): title is string => typeof title === "string" && title.length > 12).slice(0, 5);
    expect(values).toHaveLength(5);
    const everywhere = JSON.stringify({
      logs: captured.logs, diagnostics: captured.diagnostics, dropped: captured.dropped, events: captured.events,
      hubEvents: await system.hubSecurityEvents(), accessLog: system.records.accessLogRows(), answer,
    });
    const cases: Array<AnswerKeyCase<string>> = values.map((value) => ({ name: value, expected: "absent" }));
    expectRanAtLeastOne(runAnswerKeyCases(cases, ({ name }) => { expect(everywhere.includes(name), `a loaded value is in a log: ${name.slice(0, 10)}`).toBe(false); }));
  });
});
