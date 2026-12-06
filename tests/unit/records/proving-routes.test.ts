// T024 (TS-31, DEC-F013-02): the proving pages are proving pages in the simulated web build only. In any other mode the
// address is not a proving route, and the shell's own decision for it is "not found".
import { describe, expect, it } from "vitest";
import { NAVIGATION_CATALOGUE } from "../../../packages/navigation-catalogue";
import { provingRouteOf } from "../../../apps/web/src/features/framework-proving/proving-routes";
import { decideRoute } from "../../../apps/web/src/shared/shell/route-decision";

const RECORD_ID = "5eed0006-0000-4000-8000-000000001001";
const PATHS = ["/framework/records/issue", "/framework/records/commitment", `/framework/records/issue/${RECORD_ID}`];

describe("TS-31 proving routes by web mode", () => {
  it("dec_f013_02 in simulated mode the list and record addresses are proving pages", () => {
    expect(provingRouteOf("/framework/records/issue", "simulated")).toEqual({ kind: "list", table: "issue" });
    expect(provingRouteOf("/framework/records/commitment/", "simulated")).toEqual({ kind: "list", table: "commitment" });
    expect(provingRouteOf(`/framework/records/issue/${RECORD_ID}`, "simulated")).toEqual({ kind: "record", table: "issue", id: RECORD_ID });
  });

  it.each(["sandbox", "live", null, "Live", undefined])("dec_f013_02 in web mode %s no address is a proving page and the shell says not found", (mode) => {
    for (const path of PATHS) {
      expect(provingRouteOf(path, mode), path).toBeUndefined();
      expect(decideRoute(path, ["engager"], NAVIGATION_CATALOGUE, []).kind, path).toBe("not_found");
    }
  });

  it("dec_f013_02 a table with no proving page, extra path parts or a broken escape is not a proving page", () => {
    for (const path of ["/framework/records/person", "/framework/records/issue/a/b", "/framework/records/issue/%E0%A4", "/framework/records"]) {
      expect(provingRouteOf(path, "simulated"), path).toBeUndefined();
    }
  });
});
