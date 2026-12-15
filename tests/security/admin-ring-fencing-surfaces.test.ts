// F-034 T038 (CR-11, NFR-RF-01): the five administration surfaces are in the ring-fencing list, each built by F-034, each
// naming a test that exists, and the access probe asks the administration doors.
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { RECORD_DOORS } from "../../mocks/ring-fence-probe/door-registry";
import * as surfaces from "./ring-fencing-surfaces";

describe("F-034 ring-fencing surfaces (T-APRB-01)", () => {
  it("nfr_rf_01 the five surfaces are listed, built by F-034, with a checking test that exists", () => {
    expect(surfaces.ADMIN_SURFACES.map((surface) => surface.id)).toEqual([
      "admin-reference-lists", "admin-settings", "admin-usage", "admin-success-measures", "access-report-page",
    ]);
    for (const surface of surfaces.ADMIN_SURFACES) {
      expect(surface.builtBy).toBe("F-034");
      expect(existsSync(surface.checkedBy), surface.checkedBy).toBe(true);
    }
  });

  it("nfr_rf_01 no surface id is used twice across the lists", () => {
    const every = Object.values(surfaces).filter(Array.isArray).flat().map((surface) => (surface as { id: string }).id);
    expect(new Set(every).size).toBe(every.length);
  });

  it("nfr_rf_01 the probe asks every administration read door and the access-report door", () => {
    expect(RECORD_DOORS).toEqual(expect.arrayContaining([
      "admin-settings", "admin-setting-one", "admin-usage", "admin-success-measures", "admin-reference-retired", "admin-access-report",
    ]));
  });
});
