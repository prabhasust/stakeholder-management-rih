// F-021 T027 and every door task after it (TS-31; FR-034, NFR-UX-10, NFR-AVL-12, SIM-MCK-05): every commitment door under
// the records mock's fault modes, by the rules of F-014's register-read-faults and register-write-faults, as F-023 did.
// - Reads: down, slow and bad data give 503 unavailable; throttled gives 429 with Retry-After; never a partial reply;
//   duplicate gives 200 with each record once and the same totals.
// - Writes: throttled gives 429; down and bad data give 503 unavailable; slow gives 503 outcome_unknown; nothing half
//   written; duplicate gives a write that succeeds once.
// The cases are the lists in tests/support/commitment-writes.ts, so a door task adds its door there and gets every fault.
// The connector's circuit breaker opens after five failures, so each throttled, down and slow case has its own system.
// T079 (TS-33) adds the last describe: it reads the contract's 15 operation ids and fails when one is in no fault run.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadContractFile, operationsOf } from "../helpers/openapi-refs";
import type { DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { COMMITMENT_CONTRACT, commitmentLayout } from "../support/commitment-doors";
import { READ_CASES, storedState, WRITE_CASES, type ReadCase, type WriteCase } from "../support/commitment-writes";

type Outage = "throttled" | "down" | "slow";

const reads = READ_CASES.map((readCase) => [readCase.door, readCase] as const);
const writes = WRITE_CASES.map((writeCase) => [writeCase.door, writeCase] as const);

/** A problem reply of the type, holding no part of a record. */
function expectProblem(reply: DoorReply, status: number, type: string, label: string): void {
  expect(reply.status, `${label}: ${reply.text}`).toBe(status);
  expect(reply.body.type, label).toBe(`urn:srih:problem:${type}`);
  expect(reply.body.requestId, label).toBe(reply.requestId);
  for (const part of ["id", "rows", "history", "people", "commitment"]) expect(reply.body[part], `${label} ${part}`).toBeUndefined();
  for (const commitment of commitmentLayout().commitments) expect(reply.text, label).not.toContain(commitment.title);
}

function expectRetryAfter(reply: DoorReply): void {
  const seconds = Number(reply.headers["retry-after"]);
  expect(seconds).toBeGreaterThanOrEqual(1);
  expect(seconds).toBeLessThanOrEqual(60);
}

async function withOwnSystem<T>(run: (system: StartedSystem) => Promise<T>): Promise<T> {
  const own = await startSystem({ write: () => undefined });
  try {
    return await run(own);
  } finally {
    await own.stop();
  }
}

const readUnder = (readCase: ReadCase, fault: Outage) => withOwnSystem(async (system) => {
  const token = await system.tokenFor(readCase.user());
  system.records.setFault(fault);
  return readCase.call(system, token);
});

/** One write with the fault set only for the write itself; `unchanged` says the stored rows are as before. */
async function writeUnder(system: StartedSystem, writeCase: WriteCase, fault: Outage | "bad_data" | "duplicate") {
  const token = await system.tokenFor(writeCase.user());
  const send = await writeCase.prepare(system, token);
  const before = storedState(system);
  system.records.setFault(fault);
  const started = Date.now();
  try {
    const reply = await send();
    return { reply, tookMs: Date.now() - started, unchanged: () => storedState(system) === before };
  } finally {
    system.records.setFault("none");
  }
}

/** The outcome of an outage, judged while the system that took it is still up. */
const outageOnWrite = (writeCase: WriteCase, fault: Outage) => withOwnSystem(async (system) => {
  const { reply, tookMs, unchanged } = await writeUnder(system, writeCase, fault);
  return { reply, tookMs, unchanged: unchanged() };
});

describe("TS-31 the commitment read doors with the store throttled, down or slow", () => {
  it.each(reads)("fr_034 throttled: %s gives 429 with Retry-After", async (door, readCase) => {
    const reply = await readUnder(readCase, "throttled");
    expectProblem(reply, 429, "throttled", door);
    expectRetryAfter(reply);
  }, 120_000);

  it.each(reads)("fr_034 down: %s gives 503 unavailable", async (door, readCase) => {
    expectProblem(await readUnder(readCase, "down"), 503, "unavailable", door);
  }, 120_000);

  it.each(reads)("fr_034 slow: %s gives 503 unavailable after waiting", async (door, readCase) => {
    const started = Date.now();
    expectProblem(await readUnder(readCase, "slow"), 503, "unavailable", door);
    expect(Date.now() - started).toBeGreaterThan(8_000);
  }, 180_000);
});

describe("TS-31 the commitment doors in the bad-data and duplicate modes", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
  afterAll(async () => { await system?.stop(); }, 60_000);

  it.each(reads)("sim_mck_05 bad data: %s gives 503 unavailable and no partial reply", async (door, readCase) => {
    const token = await system.tokenFor(readCase.user());
    system.records.setFault("bad_data");
    try {
      expectProblem(await readCase.call(system, token), 503, "unavailable", door);
    } finally {
      system.records.setFault("none");
    }
  });

  it.each(reads)("sim_mck_05 duplicate: %s gives the same reply as a well store", async (door, readCase) => {
    const token = await system.tokenFor(readCase.user());
    const clean = await readCase.call(system, token);
    system.records.setFault("duplicate");
    try {
      const reply = await readCase.call(system, token);
      expect(reply.status, door).toBe(200);
      expect(reply.body, door).toEqual(clean.body);
    } finally {
      system.records.setFault("none");
    }
  });

  it.each(writes)("sim_mck_05 bad data: %s gives 503 unavailable and writes nothing", async (door, writeCase) => {
    system.records.reset();
    const { reply, unchanged } = await writeUnder(system, writeCase, "bad_data");
    expectProblem(reply, 503, "unavailable", door);
    expect(unchanged(), door).toBe(true);
  }, 120_000);

  it.each(writes)("sim_mck_05 duplicate: %s succeeds once", async (door, writeCase) => {
    system.records.reset();
    const { reply } = await writeUnder(system, writeCase, "duplicate");
    expect(reply.status, `${door}: ${reply.text}`).toBe(writeCase.success);
  }, 120_000);
});

describe("TS-31 the commitment write doors with the store throttled, down or slow", () => {
  it.each(writes)("fr_034 throttled: %s gives 429 with Retry-After and writes nothing", async (door, writeCase) => {
    const { reply, unchanged } = await outageOnWrite(writeCase, "throttled");
    expectProblem(reply, 429, "throttled", door);
    expectRetryAfter(reply);
    expect(unchanged, door).toBe(true);
  }, 120_000);

  it.each(writes)("fr_034 down: %s gives 503 unavailable and writes nothing", async (door, writeCase) => {
    const { reply, unchanged } = await outageOnWrite(writeCase, "down");
    expectProblem(reply, 503, "unavailable", door);
    expect(unchanged, door).toBe(true);
  }, 120_000);

  it.each(writes)("fr_034 slow: %s gives 503 outcome_unknown after waiting, never a success", async (door, writeCase) => {
    const { reply, tookMs } = await outageOnWrite(writeCase, "slow");
    expectProblem(reply, 503, "outcome_unknown", door);
    expect(tookMs).toBeGreaterThan(8_000);
  }, 180_000);
});

/** Doors whose fault run is in a test of their own: the file, and the text that makes it a fault run of that door. `deleteCommitment` changes nothing, so it has the down mode only. */
const OWN_FAULT_RUNS: Record<string, { file: string; mustContain: string[] }> = {
  deleteCommitment: { file: "tests/system/commitment-removal.test.ts", mustContain: ['setFault("down")', '"DELETE"', "urn:srih:problem:unavailable"] },
};

describe("TS-33 every commitment door has a fault run (T079)", () => {
  const operationIds = operationsOf(loadContractFile(COMMITMENT_CONTRACT)).map(({ operation }) => String(operation.operationId));

  it("fr_035 the contract has 15 operations, so the check is not empty", () => {
    expect(operationIds).toHaveLength(15);
  });

  it("fr_035 each operation is in the read cases, the write cases or its own fault run", () => {
    const covered = new Set<string>([...READ_CASES.map((one) => one.door), ...WRITE_CASES.map((one) => one.door)]);
    for (const [door, run] of Object.entries(OWN_FAULT_RUNS)) {
      const text = readFileSync(run.file, "utf8");
      for (const part of run.mustContain) expect(text, `${run.file} holds ${part}`).toContain(part);
      covered.add(door);
    }
    expect(operationIds.filter((id) => !covered.has(id))).toEqual([]);
  });

  it("fr_035 the cases name only operations of the contract, each once", () => {
    const names = [...READ_CASES.map((one) => one.door), ...WRITE_CASES.map((one) => one.door)];
    expect(new Set(names).size).toBe(names.length);
    for (const name of names) expect(operationIds, name).toContain(name);
  });
});
