// F-027 T076 (FR-005): the period filter's first choice says how far back the hub's default period reaches, which is a
// setting (`reports.periodMonths`), so the words come from the dates of the reply.
import { describe, expect, it } from "vitest";
import { defaultPeriodWords } from "./filter-choice";

describe("T-FILT-01 the words of the default period", () => {
  it.each<[string, string, string]>([
    ["2025-12-01", "2026-12-01", "Last 12 months"],
    ["2026-06-01", "2026-12-31", "Last 6 months"],
    ["2026-11-01", "2026-12-09", "Last month"],
  ])("fr_005 a reply from %s to %s reads %s", (from, to, words) => {
    expect(defaultPeriodWords({ from, to })).toBe(words);
  });
});
