// T063 (DEC-F006-10; FR-028, AM-16): the optional environment-profile property identity.repairAdministratorGroupId,
// an additive minor change to F-004's profile schema (version 1.2.0). A profile with it or without it validates; a
// value that is not one of identity.hubGroupIds is refused by the profile loader.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseEnvironmentProfile, ProfileError } from "../../services/bff/src/config/environment-profile";

const SIMULATED_PROFILE = join(__dirname, "../fixtures/environment-profiles/simulated.json");
/** "SIM Hub administrator" in the generated directory pack. */
const HUB_ADMINISTRATOR_GROUP = "0e5a1000-0000-5000-8000-8fe5689e23f2";

function simulatedProfile(): { schemaVersion: string; identity: Record<string, unknown> } {
  return JSON.parse(readFileSync(SIMULATED_PROFILE, "utf8"));
}

describe("DEC-F006-10 the repair administrator group property", () => {
  it("fr_028 the simulated profile names the hub administrator group as the repair group, at schema 1.2.0", () => {
    const profile = parseEnvironmentProfile(simulatedProfile());
    expect(profile.schemaVersion).toBe("1.2.0");
    expect(profile.identity.repairAdministratorGroupId).toBe(HUB_ADMINISTRATOR_GROUP);
  });

  it("fr_028 a profile without the property still validates (optional, additive)", () => {
    const profile = simulatedProfile();
    delete profile.identity.repairAdministratorGroupId;
    expect(parseEnvironmentProfile(profile).identity.repairAdministratorGroupId).toBeUndefined();
  });

  it("fr_028 a 1.0.0 profile still validates", () => {
    const profile = simulatedProfile();
    profile.schemaVersion = "1.0.0";
    delete profile.identity.repairAdministratorGroupId;
    expect(() => parseEnvironmentProfile(profile)).not.toThrow();
  });

  it("fr_028 a repair group that is not one of the hub groups is refused by the loader, naming the setting", () => {
    const profile = simulatedProfile();
    profile.identity.repairAdministratorGroupId = "0e5a1000-0000-5000-8000-4d57f02b7d59";
    expect(() => parseEnvironmentProfile(profile)).toThrow(ProfileError);
    expect(() => parseEnvironmentProfile(profile)).toThrow(/identity\.repairAdministratorGroupId/);
  });
});
