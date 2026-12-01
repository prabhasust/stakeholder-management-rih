// Invented-name screening tests for FR-004 and SYN-SAF-01 (F-003), updated by F-048: the stub that threw is now working screening.
import { describe, expect, it } from "vitest";
import { loadScreeningResources, matchAgainstList } from "../../data/synthetic/name-screening";

const resources = loadScreeningResources();
const list = [{ name: "Quinn Marlow", organisation: null, lineNumber: 1 }];

describe("FR-004 invented name safety", () => {
  it("rejects a name that matches the office-holder list", () => {
    expect(matchAgainstList("Quinn Marlow", list, resources)).not.toBeNull();
  });

  it("accepts a name that matches no list entry", () => {
    expect(matchAgainstList("Zed Wilder", list, resources)).toBeNull();
  });
});
