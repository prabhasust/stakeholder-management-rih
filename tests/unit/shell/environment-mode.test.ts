// F-010 FR-010, FR-011, SIM-PRN-08, threat T-10: the SIMULATED DATA marker rule fails safe.
import { describe, expect, it } from "vitest";
import { isSimulatedDataMarkerShown } from "../../../apps/web/src/shared/shell/environment-mode";

describe("isSimulatedDataMarkerShown (data-model.md 1.4)", () => {
  const cases: Array<[unknown, unknown, boolean, string]> = [
    ["simulated", "simulated", true, "simulated, any backend answer"],
    ["simulated", "live", true, "simulated web app, live backend"],
    ["simulated", undefined, true, "simulated, backend not yet known"],
    ["sandbox", "sandbox", true, "sandbox, any backend answer"],
    ["sandbox", undefined, true, "sandbox, backend not yet known"],
    [null, "live", true, "web mode missing"],
    [undefined, undefined, true, "web mode undefined"],
    ["Live", "live", true, "web mode unrecognised (capital L)"],
    ["LIVE", "live", true, "web mode unrecognised (capitals)"],
    [42, "live", true, "web mode a number"],
    ["", "live", true, "web mode empty text"],
    ["live", undefined, false, "live on the sign-in pages, backend not yet known"],
    ["live", "live", false, "both say live"],
    ["live", "simulated", true, "disagreement fails safe"],
    ["live", "sandbox", true, "live web app, sandbox backend"],
  ];
  for (const [webMode, backendMode, shown, name] of cases) {
    it(`${shown ? "shows" : "hides"} the marker: ${name}`, () => {
      expect(isSimulatedDataMarkerShown(webMode, backendMode)).toBe(shown);
    });
  }

  it("shows the marker when the backend answer is not one of the three modes", () => {
    expect(isSimulatedDataMarkerShown("live", "Live")).toBe(true);
    expect(isSimulatedDataMarkerShown("live", 7)).toBe(true);
    expect(isSimulatedDataMarkerShown("live", null)).toBe(true);
  });
});
