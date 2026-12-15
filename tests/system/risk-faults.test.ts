// F-023 T027 (TS-31; FR-024, FR-025, NFR-UX-10, SIM-MCK-05): every risk door under the records mock's fault modes, by
// the rules of F-014's register-read-faults and register-write-faults.
// - Reads: down, slow and bad data → 503 unavailable; throttled → 429 with Retry-After; never a partial reply;
//   duplicate → 200, each record once, with the same totals and cell counts.
// - Writes: throttled → 429; down and bad data → 503 unavailable; slow → 503 outcome_unknown; nothing half written;
//   duplicate → the write succeeds once.
// The connector's circuit breaker opens after five failures, so each throttled, down and slow case has its own system.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { riskDoors, riskLayout } from "../support/risk-doors";
import { READ_CASES, storedState, users, WRITE_CASES, type ReadCase, type WriteCase } from "../support/risk-writes";

type Outage = "throttled" | "down" | "slow";

const reads = READ_CASES.map((readCase) => [readCase.door, readCase] as const);
const writes = WRITE_CASES.map((writeCase) => [writeCase.door, writeCase] as const);

/** A problem reply of the type, holding no part of a record. */
function expectProblem(reply: DoorReply, status: number, type: string, label: string): void {
  expect(reply.status, `${label}: ${reply.text}`).toBe(status);
  expect(reply.body.type, label).toBe(`urn:srih:problem:${type}`);
  expect(reply.body.requestId, label).toBe(reply.requestId);
  // `title` is the problem's own heading (RFC 9457), so risk titles are looked for in the whole text instead.
  for (const part of ["id", "rows", "cells", "contacts", "matrix", "risk"]) expect(reply.body[part], `${label} ${part}`).toBeUndefined();
  for (const risk of riskLayout().risks) expect(reply.text, label).not.toContain(risk.title);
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

describe("TS-31 the risk read doors with the store throttled, down or slow", () => {
  it.each(reads)("fr_024 throttled: %s gives 429 with Retry-After", async (door, readCase) => {
    const reply = await readUnder(readCase, "throttled");
    expectProblem(reply, 429, "throttled", door);
    expectRetryAfter(reply);
  }, 120_000);

  it.each(reads)("fr_024 down: %s gives 503 unavailable", async (door, readCase) => {
    expectProblem(await readUnder(readCase, "down"), 503, "unavailable", door);
  }, 120_000);

  it.each(reads)("fr_024 slow: %s gives 503 unavailable after waiting", async (door, readCase) => {
    const started = Date.now();
    expectProblem(await readUnder(readCase, "slow"), 503, "unavailable", door);
    expect(Date.now() - started).toBeGreaterThan(8_000);
  }, 180_000);
});

describe("TS-31 the risk doors in the bad-data and duplicate modes", () => {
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
      // The same body means each record once, and the same totals, cell counts and escalated list.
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

  it("sim_mck_05 duplicate: one escalation leaves one risk row, one history line and one event", async () => {
    system.records.reset();
    const count = () => ["srih_risks", "srih_riskescalations", "srih_escalationevents"].map((entitySet) => system.records.readRows(entitySet).length);
    const escalate = WRITE_CASES.find((writeCase) => writeCase.door === "escalateRisk")!;
    const [risks, history, events] = count();
    const { reply } = await writeUnder(system, escalate, "duplicate");
    expect(reply.status, reply.text).toBe(200);
    expect(count()).toEqual([risks, history + 1, events + 1]);
    const listed = (await riskDoors.escalated(system, await system.tokenFor(users().lead))).body as { rows: Array<{ id: string }> };
    expect(new Set(listed.rows.map((row) => row.id)).size).toBe(listed.rows.length);
  });
});

describe("TS-31 the risk write doors with the store throttled, down or slow", () => {
  it.each(writes)("fr_024 throttled: %s gives 429 with Retry-After and writes nothing", async (door, writeCase) => {
    const { reply, unchanged } = await outageOnWrite(writeCase, "throttled");
    expectProblem(reply, 429, "throttled", door);
    expectRetryAfter(reply);
    expect(unchanged, door).toBe(true);
  }, 120_000);

  it.each(writes)("fr_024 down: %s gives 503 unavailable and writes nothing", async (door, writeCase) => {
    const { reply, unchanged } = await outageOnWrite(writeCase, "down");
    expectProblem(reply, 503, "unavailable", door);
    expect(unchanged, door).toBe(true);
  }, 120_000);

  it.each(writes)("fr_024 slow: %s gives 503 outcome_unknown after waiting, never a success", async (door, writeCase) => {
    const { reply, tookMs } = await outageOnWrite(writeCase, "slow");
    expectProblem(reply, 503, "outcome_unknown", door);
    expect(tookMs).toBeGreaterThan(8_000);
  }, 180_000);
});
