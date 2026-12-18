// Readiness of the three wider-backend connectors, read from the catalogue record (R-06).
// Covers FR-002, FR-012, FR-018, NFR-INT-08, NFR-ARC-02, NFR-SEC-A11, SIM-CON-06; tests T-BLK-02 (shape) and T-LOC-01.
import { describe, expect, it } from "vitest";
import {
  BLOCKED_LOCATION_NOT_RECORDED,
  BLOCKED_NO_APPROVED_DATA_CLASS,
  processingLocationOf,
  readinessOf,
} from "../../connectors/shared/readiness";

describe("readinessOf (data-model section 1)", () => {
  it("is blocked by OI-01 with the exact text when no data class is approved", () => {
    expect(readinessOf({ approvedDataClasses: [], processingLocation: "Australia" })).toEqual({
      state: "blocked",
      ruleId: "OI-01",
      reasonText: "blocked: no approved data class (OI-01)",
    });
    expect(BLOCKED_NO_APPROVED_DATA_CLASS).toBe("blocked: no approved data class (OI-01)");
  });

  it("is blocked by OI-01 first, even when the location is also missing", () => {
    expect(readinessOf({ approvedDataClasses: [], processingLocation: undefined }).ruleId).toBe("OI-01");
  });

  it("is blocked by NFR-ARC-02 with the exact text when a class is approved but no location is recorded", () => {
    expect(readinessOf({ approvedDataClasses: ["general"], processingLocation: undefined })).toEqual({
      state: "blocked",
      ruleId: "NFR-ARC-02",
      reasonText: "blocked: processing location not recorded in Australia (NFR-ARC-02)",
    });
    expect(BLOCKED_LOCATION_NOT_RECORDED).toBe("blocked: processing location not recorded in Australia (NFR-ARC-02)");
  });

  it("is ready, with no rule and no reason, when a class and an Australian location are both recorded", () => {
    expect(readinessOf({ approvedDataClasses: ["general"], processingLocation: "Australia" })).toEqual({ state: "ready" });
  });

  it("treats a location that is not exactly Australia as not recorded", () => {
    expect(readinessOf({ approvedDataClasses: ["general"], processingLocation: "New Zealand" }).ruleId).toBe("NFR-ARC-02");
  });
});

describe("T-LOC-01 processingLocationOf reads the catalogue's residency text", () => {
  it.each(["Australia (NFR-ARC-02)", "Australia geography (NFR-ARC-02)", "Australia geography", "Australia"])(
    "%s gives Australia",
    (residency) => {
      expect(processingLocationOf(residency)).toBe("Australia");
    },
  );

  it.each(["<must be Australia>", "Australia or New Zealand", "New Zealand", "", undefined])("%s gives no location", (residency) => {
    expect(processingLocationOf(residency)).toBeUndefined();
  });
});
