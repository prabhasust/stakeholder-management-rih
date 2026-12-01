// Data-class filtering for FR-004, FR-016, NFR-INT-08,
// SIM-CON-02, SIM-MCK-10 and CHK021.
import { describe, expect, it } from "vitest";
import { filterDataClassFields } from "../../connectors/shared/data-class-filter";

describe("F-002 data-class filter", () => {
  it("FR-004 omits an unapproved field instead of returning a partial result", () => {
    const result = filterDataClassFields(
      { name: "SIMULATED DATA", restricted: "synthetic" },
      { name: "general", restricted: "restricted" },
      ["general"],
      "Australia",
    );
    expect(result.value).toEqual({ name: "SIMULATED DATA" });
    expect(result.omittedFieldNames).toEqual(["restricted"]);
  });

  it("CHK021 refuses an unknown processing location", () => {
    const result = filterDataClassFields(
      { name: "SIMULATED DATA" },
      { name: "general" },
      ["general"],
      undefined,
    );
    expect(result.refused).toBe(true);
  });
});
