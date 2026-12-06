// T032 (F-050 FR-045, T-07; UI-80): the style guide has one address, and it exists only when the web mode is exactly
// "simulated" or "sandbox". The same decision is made for every other value, including a missing or oddly written one.
import { describe, expect, it } from "vitest";
import { STYLE_GUIDE_PATH, isStyleGuidePath, styleGuideRouteOf } from "./style-guide-route";

describe("style guide route", () => {
  it("fr_045 is /design-system", () => {
    expect(STYLE_GUIDE_PATH).toBe("/design-system");
  });

  it.each(["simulated", "sandbox"])("fr_045 shows the page in %s mode", (mode) => {
    expect(styleGuideRouteOf("/design-system", mode)).toEqual({ kind: "style-guide" });
  });

  it.each(["live", "Live", "SIMULATED", " sandbox", "", undefined, null, 1, {}])("t_07 shows nothing in mode %j", (mode) => {
    expect(styleGuideRouteOf("/design-system", mode)).toBeUndefined();
  });

  it.each(["/design-system/", "/design-system?x=1"])("fr_045 takes %s as the same address", (path) => {
    expect(isStyleGuidePath(path)).toBe(true);
  });

  it.each(["/design-systems", "/design-system/tokens", "/", "/stakeholders", "/Design-System"])("fr_045 does not take %s", (path) => {
    expect(isStyleGuidePath(path)).toBe(false);
    expect(styleGuideRouteOf(path, "simulated")).toBeUndefined();
  });
});
