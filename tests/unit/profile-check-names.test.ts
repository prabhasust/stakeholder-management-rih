// TS-11 TS-46 FR-009 D-18 D-20 NFR-ARC-04: no resource name, environment name or served environment is used twice.
import { describe, expect, it } from "vitest";
import { checkProfile } from "../../scripts/profile-check/check-profile";
import { JsonObject, loadFixture, setAt } from "../fixtures/f011/build-profile";

const reasonsOf = (profile: JsonObject) => checkProfile(profile, "p.json").reasons;

describe("TS-11 FR-009 D-20 a resource name is used once in the whole profile", () => {
  it("two environments with the same key vault name name both fields", () => {
    const profile = setAt(loadFixture("ust-internal"), "/environments/1/resourceNames/keyVault", "kv-srih-sim-dev");
    const hit = reasonsOf(profile).find((reason) => reason.code === "resource-name-shared");
    expect([hit?.field, hit?.otherField]).toEqual(["/environments/0/resourceNames/keyVault", "/environments/1/resourceNames/keyVault"]);
  });

  it("an environment and the hub with the same log store name name both fields", () => {
    const profile = setAt(loadFixture("ust-internal"), "/environments/0/resourceNames/logStore", "log-srih-mock-hub");
    const hit = reasonsOf(profile).find((reason) => reason.code === "resource-name-shared");
    expect([hit?.field, hit?.otherField]).toEqual(["/environments/0/resourceNames/logStore", "/mockHub/resourceNames/logStore"]);
  });

  it("a recovery key vault name equal to the same environment's own name names both fields", () => {
    const profile = setAt(loadFixture("ust-internal"), "/environments/0/recoveryResourceNames/keyVault", "kv-srih-sim-dev");
    const hit = reasonsOf(profile).find((reason) => reason.code === "resource-name-shared");
    expect([hit?.field, hit?.otherField].sort()).toEqual(["/environments/0/recoveryResourceNames/keyVault", "/environments/0/resourceNames/keyVault"]);
  });

  it("a profile with all names different has no resource-name-shared", () => {
    expect(reasonsOf(loadFixture("ust-internal")).some((reason) => reason.code === "resource-name-shared")).toBe(false);
  });
});

describe("TS-46 FR-009 D-18 names of environments and served environments are unique", () => {
  it("two environments named alike are refused, naming both names", () => {
    const hit = reasonsOf(setAt(loadFixture("ust-internal"), "/environments/1/name", "SIM-DEV")).find((reason) => reason.code === "environment-name-duplicate");
    expect([hit?.field, hit?.otherField]).toEqual(["/environments/0/name", "/environments/1/name"]);
  });

  it("an environment with the hub's name is refused, naming both names", () => {
    const hit = reasonsOf(setAt(loadFixture("ust-internal"), "/environments/0/name", "MOCK-HUB")).find((reason) => reason.code === "environment-name-duplicate");
    expect([hit?.field, hit?.otherField]).toEqual(["/environments/0/name", "/mockHub/name"]);
  });

  it("servedEnvironments naming one environment twice is refused, naming both entries", () => {
    const hit = reasonsOf(setAt(loadFixture("ust-internal"), "/mockHub/servedEnvironments", ["SIM-DEV", "SIM-INT", "SIM-DEV"])).find((reason) => reason.code === "served-environment-duplicate");
    expect([hit?.field, hit?.otherField]).toEqual(["/mockHub/servedEnvironments/0", "/mockHub/servedEnvironments/2"]);
  });

  it("repeated access groups are not refused", () => {
    const profile = setAt(loadFixture("ust-internal"), "/environments/1/accessGroups/readers", ["ref:sim-dev-readers"]);
    expect(checkProfile(profile, "p.json").result).toBe("accepted");
  });

  it("two client environments of one type are not refused for that reason (only the missing type is named)", () => {
    const profile = setAt(loadFixture("client"), "/environments/1/type", "Development");
    expect(reasonsOf(profile).map((reason) => reason.code)).toEqual(["environment-type-missing"]);
  });
});
