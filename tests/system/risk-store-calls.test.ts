// F-023 T028 (TS-29 counting part; NFR-001, NFR-PERF-02): the store calls of each risk door stay within the budgets of
// nfr-verification-plan.md. Calls are counted in the records mock's request log by the request id.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { riskDoors, riskLayout } from "../support/risk-doors";
import { READ_CASES, users, WRITE_CASES } from "../support/risk-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const READ_BUDGETS: Record<string, number> = {
  // The Local pack holds one page of risks, so the list has its tighter Local budget.
  listRisks: 5,
  getRiskMatrix: 14,
  listEscalatedRisks: 16,
  getRiskSettings: 6,
  getEscalationContacts: 4,
  getRisk: 22,
};
const WRITE_BUDGET = 28;

/** Store calls made for one reply. Access-log writes are F-006's and counted with the rest. */
const callsOf = (reply: DoorReply) => system.records.requestLog().filter((entry) => entry.requestIdentifier === reply.requestId).length;

function expectWithin(reply: DoorReply, status: number, budget: number, door: string): void {
  expect(reply.status, `${door}: ${reply.text}`).toBe(status);
  expect(callsOf(reply), door).toBeGreaterThan(0);
  // The calls are named in the failure message, so an overrun says which read caused it.
  const made = system.records.requestLog().filter((entry) => entry.requestIdentifier === reply.requestId).map((entry) => JSON.stringify(entry));
  expect(callsOf(reply), `${door}: ${made.join(" ")}`).toBeLessThanOrEqual(budget);
}

describe("TS-29 store calls per risk door (NFR-PERF-02)", () => {
  it.each(READ_CASES.map((readCase) => [readCase.door, readCase] as const))("nfr_perf_02 %s is within its budget", async (door, readCase) => {
    const reply = await readCase.call(system, await system.tokenFor(readCase.user()));
    expectWithin(reply, 200, READ_BUDGETS[door], door);
  });

  it("nfr_perf_02 a keyword and a band add no store calls, and a role filter stays within budget", async () => {
    const token = await system.tokenFor(users().lead);
    const plain = await riskDoors.list(system, token);
    const filtered = await riskDoors.list(system, token, { q: "may", band: "medium" });
    expect(callsOf(filtered)).toBeLessThanOrEqual(callsOf(plain));
    const role = riskLayout().roleIds.Regulator;
    // The plan's Local figure of six counts the reads. F-006 adds a log write after each read that returns restricted
    // rows, so every call together is held to the plan's figure for a role filter, 36.
    const byRole = await riskDoors.list(system, token, { role });
    expectWithin(byRole, 200, 36, "listRisks with role");
    const reads = system.records.requestLog().filter((entry) => entry.requestIdentifier === byRole.requestId && String(entry.outcome).startsWith("listRecords:"));
    expect(reads.length, "listRisks with role: reads").toBeLessThanOrEqual(6);
    expectWithin(await riskDoors.matrix(system, token, { role }), 200, 34, "getRiskMatrix with role");
  });

  it.each(WRITE_CASES.map((writeCase) => [writeCase.door, writeCase] as const))("nfr_perf_02 %s is within the write budget", async (door, writeCase) => {
    system.records.reset();
    const token = await system.tokenFor(writeCase.user());
    const send = await writeCase.prepare(system, token);
    expectWithin(await send(), writeCase.success, WRITE_BUDGET, door);
  });
});
