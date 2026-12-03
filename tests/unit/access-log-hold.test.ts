// T087 hold part (AM-14; FR-017): a general read whose entry could not be written is held, at most 50 entries,
// metadata only, and written on the next successful write with `lateWrite=true` in its detail, once each and never
// twice. A full queue refuses the 51st (the caller then fails closed) and writes a `queue_full` diagnostic.
import { describe, expect, it } from "vitest";
import type { AccessLogEntryInput as StoredEntry } from "../../connectors/record-store/port";
import { createAccessLog, HELD_ENTRY_LIMIT, type AccessLogEntryInput } from "../../services/bff/src/access/access-log";
import { createServiceCallContext } from "../../connectors/record-store/port";

function fakeStore() {
  const appended: StoredEntry[] = [];
  let down = false;
  return {
    appended,
    setDown(value: boolean) { down = value; },
    async appendAccessLogEntry(_context: unknown, entry: StoredEntry) {
      if (down) return { status: "failure", operation: "appendAccessLogEntry", error: { category: "unavailable", retryable: true }, durationMilliseconds: 0, retryCount: 0 } as const;
      appended.push(entry);
      return { status: "success", operation: "appendAccessLogEntry", value: { id: entry.id }, durationMilliseconds: 0, retryCount: 0 } as const;
    },
  };
}

let counter = 0;
const newId = () => `00000000-0000-4000-8000-${String(++counter).padStart(12, "0")}`;
const generalRead = (index: number): AccessLogEntryInput => ({
  caller: { objectId: "0e5a1000-0000-5000-8000-000000000001" }, requestId: `request-${index}`, action: "read", outcome: "allowed",
  receipt: "scope", recordTable: "srih_interaction", recordIds: [newId()], recordCount: 1, detail: `door=backend-for-frontend;requestId=r${index}`,
});

function setUp() {
  const store = fakeStore();
  const diagnostics: string[] = [];
  const log = createAccessLog({
    store, newId,
    serviceContext: () => createServiceCallContext("srih-bff", "test-only-service-token", { requestIdentifier: "test" }),
    diagnostic: (name) => diagnostics.push(name),
  });
  return { store, log, diagnostics };
}

describe("AccessLog.hold (AM-14)", () => {
  it("holds 50 entries, refuses the 51st with a queue_full diagnostic", async () => {
    const { store, log, diagnostics } = setUp();
    store.setDown(true);
    expect(HELD_ENTRY_LIMIT).toBe(50);
    for (let index = 0; index < 50; index += 1) expect(log.hold(generalRead(index))).toEqual({ held: true });
    expect(log.hold(generalRead(50))).toEqual({ held: false });
    expect(diagnostics).toEqual(["queue_full"]);
  });

  it("writes every held entry once, with lateWrite=true, on the next successful write", async () => {
    const { store, log } = setUp();
    store.setDown(true);
    for (let index = 0; index < 50; index += 1) log.hold(generalRead(index));
    store.setDown(false);
    expect((await log.write(generalRead(99))).written).toBe(true);
    expect(store.appended).toHaveLength(51);
    const late = store.appended.filter((entry) => String(entry.detail).includes("lateWrite=true"));
    expect(late).toHaveLength(50);
    expect(new Set(late.map((entry) => entry.requestId)).size).toBe(50);

    // Nothing is written twice, and the queue has room again.
    expect((await log.write(generalRead(100))).written).toBe(true);
    expect(store.appended).toHaveLength(52);
    expect(log.hold(generalRead(101))).toEqual({ held: true });
  });

  // pr feedback 2 item 3 (decision 20): an entry of more than 100 record ids is split into parts (R-04). When part 1
  // was written and part 2 was not, holding the entry must hold only part 2: part 1 is never written twice.
  it("holds only the unwritten parts of a split entry after a partial write, so no part is written twice", async () => {
    const { store, log } = setUp();
    const split: AccessLogEntryInput = { ...generalRead(7), recordIds: Array.from({ length: 150 }, newId), recordCount: 150 };
    const realAppend = store.appendAccessLogEntry.bind(store);
    let appendsLeft = 1;
    store.appendAccessLogEntry = async (context, entry) => {
      if (appendsLeft === 0) store.setDown(true);
      appendsLeft -= 1;
      return realAppend(context, entry);
    };

    expect((await log.write(split)).written).toBe(false);
    expect(store.appended.map((entry) => entry.partNumber)).toEqual([1]);
    expect(log.hold(split)).toEqual({ held: true });

    store.setDown(false);
    appendsLeft = Number.POSITIVE_INFINITY;
    expect((await log.write(generalRead(8))).written).toBe(true);
    const ofSplit = store.appended.filter((entry) => entry.requestId === split.requestId);
    expect(ofSplit.map((entry) => [entry.partNumber, entry.partCount, String(entry.detail).includes("lateWrite=true")]))
      .toEqual([[1, 2, false], [2, 2, true]]);
    // Every record id of the request is written exactly once, and both parts share no id.
    const writtenIds = ofSplit.flatMap((entry) => String(entry.recordIds).split("\n"));
    expect(writtenIds).toHaveLength(150);
    expect(new Set(writtenIds).size).toBe(150);
    expect(new Set(ofSplit.map((entry) => entry.id)).size).toBe(2);
  });

  it("keeps the held entries when the store fails again during the late write", async () => {
    const { store, log } = setUp();
    store.setDown(true);
    log.hold(generalRead(1));
    expect((await log.write(generalRead(2))).written).toBe(false);
    store.setDown(false);
    await log.write(generalRead(3));
    expect(store.appended.filter((entry) => String(entry.detail).includes("lateWrite=true"))).toHaveLength(1);
  });
});
