// Exact and partial name matching tests for FR-009, FR-010 (TS-09, TS-10), SYN-CHK-01 and SIM-DAT-01:
// no invented name may match a real office-holder.
import { describe, expect, it } from "vitest";
import type { OfficeHolderEntry } from "../../data/synthetic/office-holder-list";
import { loadScreeningResources, matchAgainstList } from "../../data/synthetic/name-screening";

const resources = loadScreeningResources();

function entry(name: string, organisation: string | null = "Invented Test Body"): OfficeHolderEntry {
  return { name, organisation, lineNumber: 1 };
}

const list = [entry("Quinn Marlow"), entry("William Fenwick", "A Different Body"), entry("Ravi Holt", null)];

describe("FR-009 exact match", () => {
  it("rejects an exact match whatever the organisation", () => {
    expect(matchAgainstList("Quinn Marlow", list, resources)).toEqual({ reason: "exact", partialForm: null });
    expect(matchAgainstList("William Fenwick", list, resources)).toEqual({ reason: "exact", partialForm: null });
  });

  it("rejects an exact match against an entry with an empty organisation", () => {
    expect(matchAgainstList("Ravi Holt", list, resources)).toEqual({ reason: "exact", partialForm: null });
  });

  it("matches exactly after normalisation", () => {
    expect(matchAgainstList("Dr QUINN Marlow", list, resources)?.reason).toBe("exact");
  });
});

describe("FR-010 partial matches", () => {
  it("form 1: the same given and family name in the other order", () => {
    expect(matchAgainstList("Marlow Quinn", list, resources)).toEqual({ reason: "partial", partialForm: 1 });
  });

  it("form 2: a middle name added or dropped", () => {
    expect(matchAgainstList("Quinn Rex Marlow", list, resources)).toEqual({ reason: "partial", partialForm: 2 });
    expect(matchAgainstList("Ravi Dev Holt", list, resources)).toEqual({ reason: "partial", partialForm: 2 });
  });

  it("form 4: a common short form of the given name, checked before form 3", () => {
    expect(matchAgainstList("Will Fenwick", list, resources)).toEqual({ reason: "partial", partialForm: 4 });
    expect(matchAgainstList("Bill Fenwick", list, resources)).toEqual({ reason: "partial", partialForm: 4 });
  });

  it("form 3: the same family name and the same first initial", () => {
    expect(matchAgainstList("Quentin Marlow", list, resources)).toEqual({ reason: "partial", partialForm: 3 });
  });

  it("accepts near misses", () => {
    expect(matchAgainstList("Quinn Ashby", list, resources)).toBeNull();
    expect(matchAgainstList("Quinn Marlowe", list, resources)).toBeNull();
    expect(matchAgainstList("Dana Marlow", list, resources)).toBeNull();
  });

  it("matches a one-token entry only exactly", () => {
    expect(matchAgainstList("Madonna", [entry("Madonna")], resources)?.reason).toBe("exact");
    expect(matchAgainstList("Anna Madonna", [entry("Madonna")], resources)).toBeNull();
  });
});
