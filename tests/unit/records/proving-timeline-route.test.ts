// F-016 T015: the proving page of the timeline building block is a proving page in the simulated web build only, like
// F-013's proving pages (DEC-F013-02). In any other mode the address is not found.
import { describe, expect, it } from "vitest";
import { provingRouteOf } from "../../../apps/web/src/features/framework-proving/proving-routes";

describe("the timeline proving route", () => {
  it("is a proving page in simulated mode, with or without a trailing slash", () => {
    expect(provingRouteOf("/framework/timeline", "simulated")).toEqual({ kind: "timeline" });
    expect(provingRouteOf("/framework/timeline/", "simulated")).toEqual({ kind: "timeline" });
  });

  it.each(["sandbox", "live", null, undefined])("is not a proving page in web mode %s", (mode) => {
    expect(provingRouteOf("/framework/timeline", mode)).toBeUndefined();
  });

  it("is not a proving page with extra path parts", () => {
    expect(provingRouteOf("/framework/timeline/more", "simulated")).toBeUndefined();
  });
});
