// T063 (DEC-F006-10; FR-028, AM-16): the optional environment-profile property identity.repairAdministratorGroupId,
// an additive minor change to the profile schema: 1.2.0 is F-010's 1.1.0 plus this property (pr feedback 1 item C).
// A 1.2.0 profile with it or without it validates, a 1.1.0 profile stays valid, and a value that is not one of
// identity.hubGroupIds is refused by the profile loader. The shared simulated fixture stays at 1.1.0 (F-010's tests
// pin it); the F-006 suites raise it to 1.2.0 with tests/support/access-backend.ts's raiseToRepairProfile.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseEnvironmentProfile, ProfileError } from "../../services/bff/src/config/environment-profile";
import { raiseToRepairProfile } from "../support/access-backend";

const SIMULATED_PROFILE = join(__dirname, "../fixtures/environment-profiles/simulated.json");
/** "SIM Hub administrator" in the generated directory pack. */
const HUB_ADMINISTRATOR_GROUP = "0e5a1000-0000-5000-8000-8fe5689e23f2";

type ProfileJson = { schemaVersion: string; identity: Record<string, unknown> };

function simulatedProfile(): ProfileJson {
  return JSON.parse(readFileSync(SIMULATED_PROFILE, "utf8"));
}

function repairProfile(): ProfileJson {
  const profile = simulatedProfile();
  raiseToRepairProfile(profile);
  return profile;
}

describe("DEC-F006-10 the repair administrator group property", () => {
  it("fr_028 the F-006 profile names the hub administrator group as the repair group, at schema 1.2.0", () => {
    const profile = parseEnvironmentProfile(repairProfile());
    expect(profile.schemaVersion).toBe("1.2.0");
    expect(profile.identity.repairAdministratorGroupId).toBe(HUB_ADMINISTRATOR_GROUP);
  });

  it("fr_028 a 1.2.0 profile without the property still validates (optional, additive)", () => {
    const profile = repairProfile();
    delete profile.identity.repairAdministratorGroupId;
    expect(parseEnvironmentProfile(profile).identity.repairAdministratorGroupId).toBeUndefined();
  });

  it("fr_028 the shared fixture (1.4.0 since F-050) still validates and names no repair group", () => {
    const profile = parseEnvironmentProfile(simulatedProfile());
    expect(profile.schemaVersion).toBe("1.4.0");
    expect(profile.identity.repairAdministratorGroupId).toBeUndefined();
  });

  it("fr_028 a 1.1.0 profile that names a repair group is refused: the property belongs to 1.2.0", () => {
    const profile = repairProfile();
    profile.schemaVersion = "1.1.0";
    expect(() => parseEnvironmentProfile(profile)).toThrow(ProfileError);
  });

  it("fr_028 a 1.0.0 profile is refused, as F-010 decided", () => {
    const profile = simulatedProfile();
    profile.schemaVersion = "1.0.0";
    expect(() => parseEnvironmentProfile(profile)).toThrow(ProfileError);
  });

  it("fr_028 a repair group that is not one of the hub groups is refused by the loader, naming the setting", () => {
    const profile = repairProfile();
    profile.identity.repairAdministratorGroupId = "0e5a1000-0000-5000-8000-4d57f02b7d59";
    expect(() => parseEnvironmentProfile(profile)).toThrow(ProfileError);
    expect(() => parseEnvironmentProfile(profile)).toThrow(/identity\.repairAdministratorGroupId/);
  });
});
