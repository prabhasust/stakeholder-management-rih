// F-024 T030 (TS-26 system part; FR-005, FR-024, FR-025, NFR-002, NFR-AVL-12, SIM-MCK-05): every document door under the
// mocks' fault modes, by the rules of F-023's risk-faults. Fully green at T091.
// - Reads, with the records mock (and for the content door the documents mock) faulted: down, slow and bad data give
//   503 unavailable; throttled gives 429 with Retry-After; never a partial reply. Duplicate gives 200 with each record
//   once, and the same `total` and `filterValues` as a well store.
// - Writes, with the records mock faulted: throttled gives 429, down and bad data give 503, slow gives 503
//   outcome_unknown; nothing is half written; duplicate writes once.
// - The upload reads the settings before it writes, so a records fault gives a read's 503 and stores nothing.
// A fresh system for each throttled, down and slow case: the connector's circuit breaker opens after five failures.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { documentLayout, READ_CASES, storedState, WRITE_CASES, type ReadCase, type WriteCase } from "../support/document-doors";

type Outage = "throttled" | "down" | "slow";

const reads = READ_CASES.map((readCase) => [readCase.door, readCase] as const);
const writes = WRITE_CASES.map((writeCase) => [writeCase.door, writeCase] as const);
const UPLOAD = "uploadDocument";

/** A problem reply of the type, holding no part of a document. */
function expectProblem(reply: DoorReply, status: number, types: string[], label: string): void {
  expect(reply.status, `${label}: ${reply.text}`).toBe(status);
  expect(types.map((type) => `urn:srih:problem:${type}`), label).toContain(reply.body.type);
  expect(reply.body.requestId, label).toBe(reply.requestId);
  for (const part of ["id", "rows", "document", "highlights", "entries", "types"]) expect(reply.body[part], `${label} ${part}`).toBeUndefined();
  for (const document of documentLayout().documents.slice(0, 40)) expect(reply.text, label).not.toContain(document.title);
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

/** The documents mock serves the bytes only, so only the content door is asked of it as well as of the records mock. */
const setFaults = (system: StartedSystem, door: string, fault: Outage | "bad_data" | "duplicate" | "none") => {
  system.records.setFault(fault);
  if (door === "openDocumentContent") system.setMockFault(system.documents.runId, fault);
};

const readUnder = (readCase: ReadCase, fault: Outage) => withOwnSystem(async (system) => {
  const token = await system.tokenFor(readCase.user());
  setFaults(system, readCase.door, fault);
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

describe("TS-26 the document read doors with a store throttled, down or slow", () => {
  it.each(reads)("fr_024 throttled: %s gives 429 with Retry-After", async (door, readCase) => {
    const reply = await readUnder(readCase, "throttled");
    expectProblem(reply, 429, ["throttled"], door);
    expectRetryAfter(reply);
  }, 120_000);

  it.each(reads)("fr_024 down: %s gives 503 unavailable", async (door, readCase) => {
    expectProblem(await readUnder(readCase, "down"), 503, ["unavailable"], door);
  }, 120_000);

  it.each(reads)("fr_024 slow: %s gives 503 unavailable after waiting", async (door, readCase) => {
    const started = Date.now();
    expectProblem(await readUnder(readCase, "slow"), 503, ["unavailable"], door);
    expect(Date.now() - started).toBeGreaterThan(8_000);
  }, 180_000);
});

describe("TS-26 the document doors in the bad-data and duplicate modes", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
  afterAll(async () => { await system?.stop(); }, 60_000);

  it.each(reads)("sim_mck_05 bad data: %s gives 503 unavailable and no partial reply", async (door, readCase) => {
    const token = await system.tokenFor(readCase.user());
    setFaults(system, door, "bad_data");
    try {
      expectProblem(await readCase.call(system, token), 503, ["unavailable"], door);
    } finally {
      setFaults(system, door, "none");
    }
  });

  it.each(reads)("sim_mck_05 duplicate: %s gives the same reply as a well store, each record once", async (door, readCase) => {
    const token = await system.tokenFor(readCase.user());
    const clean = await readCase.call(system, token);
    setFaults(system, door, "duplicate");
    try {
      const reply = await readCase.call(system, token);
      expect(reply.status, door).toBe(200);
      // The same body means each record once, and the same total and filter values.
      if (door === "openDocumentContent") expect(reply.text, door).toBe(clean.text);
      else expect(reply.body, door).toEqual(clean.body);
    } finally {
      setFaults(system, door, "none");
    }
  });

  it.each(writes)("sim_mck_05 bad data: %s gives 503 and writes nothing", async (door, writeCase) => {
    system.records.reset();
    const { reply, unchanged } = await writeUnder(system, writeCase, "bad_data");
    expectProblem(reply, 503, door === UPLOAD ? ["unavailable", "store_unavailable"] : ["unavailable"], door);
    expect(unchanged(), door).toBe(true);
  }, 120_000);

  it.each(writes)("sim_mck_05 duplicate: %s succeeds once", async (door, writeCase) => {
    system.records.reset();
    const { reply } = await writeUnder(system, writeCase, "duplicate");
    expect(reply.status, `${door}: ${reply.text}`).toBe(writeCase.success);
    const documents = system.records.readRows("srih_documents");
    expect(new Set(documents.map((row) => JSON.stringify(row))).size, "each document row once").toBe(documents.length);
  }, 120_000);
});

describe("TS-26 the document write doors with the store throttled, down or slow", () => {
  it.each(writes)("fr_024 throttled: %s gives 429 with Retry-After and writes nothing", async (door, writeCase) => {
    const { reply, unchanged } = await outageOnWrite(writeCase, "throttled");
    // An upload reads the settings first; a store that stays throttled gives a refusal that stored nothing (Q6).
    if (door === UPLOAD && reply.status === 503) expectProblem(reply, 503, ["unavailable", "store_unavailable"], door);
    else {
      expectProblem(reply, 429, ["throttled"], door);
      expectRetryAfter(reply);
    }
    expect(unchanged, door).toBe(true);
  }, 120_000);

  it.each(writes)("fr_024 down: %s gives 503 unavailable and writes nothing", async (door, writeCase) => {
    const { reply, unchanged } = await outageOnWrite(writeCase, "down");
    expectProblem(reply, 503, door === UPLOAD ? ["unavailable", "store_unavailable"] : ["unavailable"], door);
    expect(unchanged, door).toBe(true);
  }, 120_000);

  it.each(writes)("fr_024 slow: %s gives 503 outcome_unknown after waiting, never a success", async (door, writeCase) => {
    const { reply, tookMs } = await outageOnWrite(writeCase, "slow");
    // The upload's first store call is a read, so a slow store gives a read's 503 before anything is sent for writing.
    expectProblem(reply, 503, door === UPLOAD ? ["unavailable", "store_unavailable", "outcome_unknown"] : ["outcome_unknown"], door);
    expect(tookMs).toBeGreaterThan(8_000);
  }, 180_000);
});
