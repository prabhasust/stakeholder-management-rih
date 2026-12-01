// TS-01 TS-02 TS-03 FR-006 SC-001: only the four Australian regions are accepted, in every region field.
import { describe, expect, it } from "vitest";
import { checkProfile } from "../../scripts/profile-check/check-profile";
import { AUSTRALIAN_REGIONS } from "../../scripts/profile-check/types";
import { JsonObject, loadFixture, readNonAustralianRegions, removeAt, setAt } from "../fixtures/f011/build-profile";

const REGION_FIELDS = [
  "/environments/0/primaryRegion",
  "/environments/0/recoveryRegion",
  "/environments/0/resourceRegions/keyVault",
  "/environments/0/resourceRegions/containerRegistry",
  "/environments/0/resourceRegions/logStore",
  "/environments/0/resourceRegions/applicationInsights",
  "/mockHub/primaryRegion",
  "/mockHub/recoveryRegion",
  "/mockHub/resourceRegions/keyVault",
  "/mockHub/resourceRegions/containerRegistry",
  "/mockHub/resourceRegions/logStore",
];

/** Puts a region value in one field, creating the resourceRegions object when the field is inside it. */
function withRegion(field: string, value: string): JsonObject {
  const base = loadFixture("ust-internal");
  const parent = field.slice(0, field.lastIndexOf("/"));
  const prepared = parent.endsWith("resourceRegions") ? setAt(base, parent, {}) : base;
  return setAt(prepared, field, value);
}

const reasonsAt = (profile: JsonObject, field: string) => checkProfile(profile, "p.json").reasons.filter((reason) => reason.field === field);

describe("TS-01 FR-006 each Australian region is accepted", () => {
  it.each(AUSTRALIAN_REGIONS)("%s as primary region", (region) => {
    expect(checkProfile(withRegion("/environments/0/primaryRegion", region), "p.json").result).toBe("accepted");
  });
});

describe("TS-02 FR-006 SC-001 a region outside Australia is refused in every region field", () => {
  const outside = readNonAustralianRegions();

  it("reads the repository's list, so the test set equals it", () => {
    expect(outside.length).toBeGreaterThan(50);
  });

  it.each(REGION_FIELDS)("every listed region in %s gives exactly one region-not-australian naming the field", (field) => {
    for (const region of outside) {
      const reasons = reasonsAt(withRegion(field, region), field);
      expect(reasons.map((reason) => reason.code), region).toEqual(["region-not-australian"]);
      expect(reasons[0].value).toBe(region);
      expect(reasons[0].allowed).toEqual(AUSTRALIAN_REGIONS);
    }
  });

  it("a display name such as 'Australia East' is refused, with the value printed", () => {
    const reasons = reasonsAt(withRegion("/environments/0/primaryRegion", "Australia East"), "/environments/0/primaryRegion");
    expect(reasons).toHaveLength(1);
    expect(reasons[0]).toMatchObject({ code: "region-not-australian", value: "Australia East" });
  });

  it("a wrong case is refused", () => {
    expect(reasonsAt(withRegion("/mockHub/recoveryRegion", "AustraliaEast"), "/mockHub/recoveryRegion")[0].code).toBe("region-not-australian");
  });

  it("'global' is never accepted in a profile region field", () => {
    expect(reasonsAt(withRegion("/environments/0/resourceRegions/logStore", "global"), "/environments/0/resourceRegions/logStore")[0].code).toBe("region-not-australian");
  });

  it("a region value that is not plain letters and digits is refused without being printed", () => {
    const reasons = reasonsAt(withRegion("/environments/0/primaryRegion", "region-with-dashes!"), "/environments/0/primaryRegion");
    expect(reasons[0].code).toBe("region-not-australian");
    expect(reasons[0].value).toBeUndefined();
  });
});

describe("TS-03 FR-006 a missing region is region-missing, and nothing else", () => {
  it.each(["/environments/0/primaryRegion", "/environments/0/recoveryRegion", "/mockHub/primaryRegion", "/mockHub/recoveryRegion"])(
    "no region at %s",
    (field) => {
      const reasons = reasonsAt(removeAt(loadFixture("ust-internal"), field), field);
      expect(reasons.map((reason) => reason.code)).toEqual(["region-missing"]);
    },
  );
});
