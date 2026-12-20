// F-035 T034 and T038 (TS-14, interaction part; FR-003, FR-009; DEC-F035-09 option (a), research R-03): what a confirmed interaction
// writes to the activity feed. One `interaction-confirmed` entry per linked person and per distinct current organisation of those
// people, in change sets of 2 to 60 written before the interaction's own set, each set retried alone.
import { describe, expect, it } from "vitest";
import type { ChangeSetWrite } from "../../connectors/record-store/port";
import { createFailureResult, createSuccessResult, type ConnectorResult } from "../../connectors/shared/result";
import { confirmedChanges, planEntrySets, writeSetsOneByOne } from "../../services/bff/src/activity/interaction-entries";

const person = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const organisation = (n: number) => `00000000-0000-4000-9000-${String(n).padStart(12, "0")}`;
const INTERACTION = "00000000-0000-4000-a000-000000000001";

describe("confirmedChanges: who gets an entry", () => {
  it("fr_003 one entry for each linked person and each distinct organisation, people first, all naming the interaction", () => {
    const changes = confirmedChanges(INTERACTION, "rev", [
      { person: person(1), organisation: organisation(1) }, { person: person(2), organisation: organisation(1) }, { person: person(3), organisation: organisation(2) },
    ]);
    expect(changes.map((change) => [change.recordTable, change.record])).toEqual([
      ["person", person(1)], ["person", person(2)], ["person", person(3)], ["organisation", organisation(1)], ["organisation", organisation(2)],
    ]);
    for (const change of changes) expect(change).toMatchObject({ change: "interaction-confirmed", related: INTERACTION, revision: "rev" });
  });

  it("fr_003 a person linked twice (two roles) gives one entry, and a person with no organisation gives no organisation entry", () => {
    const changes = confirmedChanges(INTERACTION, "rev", [{ person: person(1), organisation: null }, { person: person(1), organisation: null }]);
    expect(changes.map((change) => change.record)).toEqual([person(1)]);
  });
});

describe("planEntrySets: sets of 2 to 60 writes (R-03)", () => {
  const entries = (count: number): ChangeSetWrite[] => Array.from({ length: count }, (_, index) => ({ action: "create", table: "activity", id: `entry-${index}`, fields: {} }));
  it("fr_003 entries that fit beside the interaction's writes join its set; others come first in sets of their own", () => {
    const small = planEntrySets(entries(4), 5);
    expect([small.before, small.beside.length]).toEqual([[], 4]);
    // 40 links, 40 organisations: the interaction holds 51 writes, the entries are 80: sets of 60 and 20, then its own 51.
    const big = planEntrySets(entries(80), 51);
    expect(big.before.map((set) => set.length)).toEqual([60, 20]);
    expect(big.beside).toEqual([]);
    // 61 entries never leave a set of one: 59 and 2.
    expect(planEntrySets(entries(61), 51).before.map((set) => set.length)).toEqual([59, 2]);
  });
});

describe("writeSetsOneByOne: each set retried alone", () => {
  const sets = (count: number): ChangeSetWrite[][] => Array.from({ length: count }, (_, set) => [{ action: "create", table: "activity", id: `set-${set}`, fields: {} }, { action: "create", table: "activity", id: `set-${set}b`, fields: {} }]);
  const ok = createSuccessResult({ operation: "applyChangeSet", value: {} });
  const failed = (category: "unavailable" | "conflict" | "timeout") => createFailureResult({ operation: "applyChangeSet", category, durationMilliseconds: 0, retryCount: 0 });

  it("fr_003 a set that fails once is sent again alone, with the same ids; the sets already written are not sent again", async () => {
    const sent: string[] = [];
    let failedOnce = false;
    const apply = async (set: ChangeSetWrite[]): Promise<ConnectorResult<unknown>> => {
      sent.push((set[0] as { id: string }).id);
      if ((set[0] as { id: string }).id === "set-1" && !failedOnce) { failedOnce = true; return failed("unavailable"); }
      return ok;
    };
    expect(await writeSetsOneByOne(apply, sets(3))).toBeUndefined();
    expect(sent).toEqual(["set-0", "set-1", "set-1", "set-2"]);
  });

  it("fr_003 a set the store says is already there (the same ids) counts as written, and nothing is written twice", async () => {
    const sent: string[] = [];
    const apply = async (set: ChangeSetWrite[]): Promise<ConnectorResult<unknown>> => { sent.push((set[0] as { id: string }).id); return failed("conflict"); };
    expect(await writeSetsOneByOne(apply, sets(2))).toBeUndefined();
    expect(sent).toEqual(["set-0", "set-1"]);
  });

  it("fr_003 a set that keeps failing stops the rest and gives its failure after three tries", async () => {
    const sent: string[] = [];
    const apply = async (set: ChangeSetWrite[]): Promise<ConnectorResult<unknown>> => { sent.push((set[0] as { id: string }).id); return failed("timeout"); };
    const result = await writeSetsOneByOne(apply, sets(3));
    expect(result?.status).toBe("failure");
    expect(result?.error.category).toBe("timeout");
    expect(sent).toEqual(["set-0", "set-0", "set-0"]);
  });
});
