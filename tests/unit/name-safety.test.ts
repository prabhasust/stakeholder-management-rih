// Invented-name screening tests for FR-004 and SYN-SAF-01.
import { describe, expect, it } from "vitest";
import { isInventedPersonNameSafe } from "../../data/synthetic/name-screening";

describe("FR-004 invented name safety", () => {
  it("fails clearly when no office-holder screening list is configured", () => {
    expect(() => isInventedPersonNameSafe()).toThrow(
      "No office-holder screening list is configured",
    );
  });
});
