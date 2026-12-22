// T005 (T-SEAL-02 marking words; CR-F030-06; FR-035, NFR-SEC-D03): a file that draws on a restricted record is marked
// "Sensitivity: Ministerial – restricted", and a level the code does not know counts as restricted (fail closed). F-027's own cases
// do not change: a file that counts only general records is General, and a file with a sensitive record is Sensitive.
// Written before T006: it fails until `Marking` has `restricted`.
import { describe, expect, it } from "vitest";
import { markingOf, MARKING_WORDS } from "../../../services/bff/src/reports/export-content";
import { emptyLiveRecords, type LiveRecords, type RecordKind } from "../../../services/bff/src/reports/row-check";

const ID = "5eed0030-0000-4000-8000-000000000001";

function counting(level: string | undefined): { counted: Record<RecordKind, Set<string>>; live: LiveRecords } {
  const live = emptyLiveRecords();
  live.interaction.set(ID, { state: "active", sensitivity: level as never });
  const counted: Record<RecordKind, Set<string>> = { organisation: new Set(), person: new Set(), interaction: new Set([ID]), commitment: new Set(), risk: new Set() };
  return { counted, live };
}

describe("the marking of a file", () => {
  it("is restricted when a counted record is restricted, in the words 'Sensitivity: Ministerial – restricted'", () => {
    const { counted, live } = counting("restricted");
    expect(markingOf(counted, live)).toBe("restricted");
    expect(MARKING_WORDS.restricted).toBe("Sensitivity: Ministerial – restricted");
  });

  it("is restricted when the level is one the code does not know (fail closed)", () => {
    const { counted, live } = counting("top-secret");
    expect(markingOf(counted, live)).toBe("restricted");
  });

  it("keeps F-027's two cases: sensitive when a counted record is sensitive, and general otherwise", () => {
    expect(markingOf(...Object.values(counting("sensitive")) as [never, never])).toBe("sensitive");
    expect(markingOf(...Object.values(counting("general")) as [never, never])).toBe("general");
    const nothing = counting("general");
    nothing.counted.interaction.clear();
    expect(markingOf(nothing.counted, nothing.live)).toBe("general");
  });

  it("ranks restricted above sensitive when a file counts both", () => {
    const { counted, live } = counting("restricted");
    const other = "5eed0030-0000-4000-8000-000000000002";
    live.interaction.set(other, { state: "active", sensitivity: "sensitive" });
    counted.interaction.add(other);
    expect(markingOf(counted, live)).toBe("restricted");
  });
});
