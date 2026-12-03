// FR-005, FR-007, FR-009, FR-015, FR-016, FR-034, NFR-ARC-10, NFR-ARC-13, NFR-INT-05: profile loader start-up guards.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadEnvironmentProfile, parseEnvironmentProfile } from "../../services/bff/src/config/environment-profile";

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- test mutates nested fixture fields

const fixture = (name: string): Json =>
  JSON.parse(readFileSync(`tests/fixtures/environment-profiles/${name}.json`, "utf8")) as Json;

/** A copy of the sandbox fixture with one URL field replaced. */
function sandboxWith(section: "identity" | "directoryConnector", field: string, url: string): Json {
  const profile = fixture("sandbox");
  profile[section][field] = url;
  return profile;
}

describe("environment profile loader", () => {
  it("loads the simulated fixture and returns its settings", () => {
    const profile = loadEnvironmentProfile("tests/fixtures/environment-profiles/simulated.json");
    expect(profile.mode).toBe("simulated");
    // The two test-seed hub groups and the 11 hub groups of the generated identity seed (one for each SIM 6.2 persona line).
    expect(profile.identity.hubGroupIds).toHaveLength(13);
    expect(profile.identity.hubGroupIds).toEqual(expect.arrayContaining(["0e5a1000-0000-5000-8000-0000000000c1", "0e5a1000-0000-5000-8000-0000000000c2"]));
    expect(profile.signIn).toEqual({ slowNoticeSeconds: 3, timeLimitSeconds: 8 });
  });

  it("says in plain words that a profile file is missing, not a raw file-system error", () => {
    expect(() => loadEnvironmentProfile("tests/fixtures/environment-profiles/no-such-profile.json")).toThrow(
      /environment profile file could not be read/,
    );
  });

  it("loads the profile when the working directory is not the repository root", () => {
    const here = process.cwd();
    const absolute = `${here}/tests/fixtures/environment-profiles/simulated.json`;
    process.chdir("/");
    try {
      expect(loadEnvironmentProfile(absolute).mode).toBe("simulated");
    } finally {
      process.chdir(here);
    }
  });

  it("loads the sandbox fixture", () => {
    expect(parseEnvironmentProfile(fixture("sandbox")).mode).toBe("sandbox");
  });

  const loopbackHosts = ["localhost", "127.0.0.2", "[::1]", "0.0.0.0"];
  const urlFields: Array<["identity" | "directoryConnector", string]> = [
    ["identity", "trustedIssuer"],
    ["identity", "metadataUrl"],
    ["directoryConnector", "tokenUrl"],
    ["directoryConnector", "graphBaseUrl"],
  ];
  for (const [section, field] of urlFields) {
    for (const host of loopbackHosts) {
      it(`refuses a sandbox profile whose ${field} names ${host}`, () => {
        const profile = sandboxWith(section, field, `https://${host}:3101/path`);
        expect(() => parseEnvironmentProfile(profile)).toThrow(new RegExp(`${field}.*this computer`));
      });
    }
  }

  it("refuses a live profile whose trustedIssuer names localhost, in any letter case", () => {
    const profile = { ...sandboxWith("identity", "trustedIssuer", "https://LocalHost/tenant/v2.0"), mode: "live" };
    expect(() => parseEnvironmentProfile(profile)).toThrow(/trustedIssuer.*this computer/);
  });

  it("refuses simulated mode in a client environment", () => {
    const profile = { ...fixture("simulated"), environment: "client" };
    expect(() => parseEnvironmentProfile(profile)).toThrow(/simulated.*client/i);
  });

  it("refuses a time limit that is not greater than the slow notice", () => {
    const profile = fixture("simulated");
    profile.signIn = { slowNoticeSeconds: 8, timeLimitSeconds: 8 };
    expect(() => parseEnvironmentProfile(profile)).toThrow(/timeLimitSeconds.*greater than.*slowNoticeSeconds/);
  });

  it("refuses live mode in a simulation environment with the shared live-mode refusal", () => {
    const profile = { ...fixture("sandbox"), mode: "live", environment: "simulation" };
    expect(() => parseEnvironmentProfile(profile)).toThrow(/Live mode is refused/);
  });

  it("refuses a processing location other than Australia", () => {
    const profile = fixture("simulated");
    profile.directoryConnector.processingLocation = "Singapore";
    expect(() => parseEnvironmentProfile(profile)).toThrow(/processingLocation/);
  });

  it("refuses an empty list of hub groups", () => {
    const profile = fixture("simulated");
    profile.identity.hubGroupIds = [];
    expect(() => parseEnvironmentProfile(profile)).toThrow(/hubGroupIds/);
  });

  it("refuses a setting the schema does not declare, naming the setting in plain words", () => {
    const profile = fixture("simulated");
    profile.identity.unlistedSetting = "not-in-the-schema";
    expect(() => parseEnvironmentProfile(profile)).toThrow(/identity.*unlistedSetting/);
  });

  it("never puts a settings value in a refusal message", () => {
    const profile = fixture("simulated");
    profile.identity.hubGroupIds = [];
    profile.identity.tenantId = "tenant-value-that-must-not-appear";
    try {
      parseEnvironmentProfile(profile);
      throw new Error("expected a refusal");
    } catch (error) {
      expect((error as Error).message).not.toContain("tenant-value-that-must-not-appear");
    }
  });
});

// F-010 FR-006, NFR-ARC-10, threat T-07: profile 1.1.0 adds the group-to-role mapping and the shell settings.
describe("environment profile loader, version 1.1.0 (F-010)", () => {
  const refusal = (profile: Json): string => {
    try {
      parseEnvironmentProfile(profile);
    } catch (error) {
      return (error as Error).message;
    }
    throw new Error("expected a refusal");
  };

  it("loads the simulated fixture with its group-to-role mapping and shell settings", () => {
    const profile = parseEnvironmentProfile(fixture("simulated"));
    expect(profile.schemaVersion).toBe("1.1.0");
    expect(profile.identity.hubGroupRoles).toHaveLength(profile.identity.hubGroupIds.length);
    expect(profile.shell.navigation).toHaveLength(15);
  });

  it("refuses a 1.0.0 profile with a plain message", () => {
    const profile = { ...fixture("simulated"), schemaVersion: "1.0.0" };
    expect(refusal(profile)).toMatch(/schemaVersion/);
  });

  it("refuses hubGroupRoles that leave out a hub group, naming the field and no group id", () => {
    const profile = fixture("simulated");
    const leftOut = profile.identity.hubGroupRoles.pop().groupId as string;
    const message = refusal(profile);
    expect(message).toMatch(/hubGroupRoles/);
    expect(message).not.toContain(leftOut);
  });

  it("refuses hubGroupRoles that list one group twice", () => {
    const profile = fixture("simulated");
    profile.identity.hubGroupRoles.push({ ...profile.identity.hubGroupRoles[0] });
    expect(refusal(profile)).toMatch(/hubGroupRoles/);
  });

  it("refuses hubGroupRoles that name a group that is not a hub group", () => {
    const profile = fixture("simulated");
    profile.identity.hubGroupRoles[0].groupId = "0e5a1000-0000-5000-8000-0000000000ff";
    const message = refusal(profile);
    expect(message).toMatch(/hubGroupRoles/);
    expect(message).not.toContain("0000000000ff");
  });

  it("refuses a role written as an FS name or as an unknown string", () => {
    for (const role of ["SRIH Engager", "board_report_reader"]) {
      const profile = fixture("simulated");
      profile.identity.hubGroupRoles[0].roles = [role];
      expect(refusal(profile), role).toMatch(/hubGroupRoles/);
    }
  });

  it("refuses navigation rows that are not the 15 catalogue items once each, in order", () => {
    const missing = fixture("simulated");
    missing.shell.navigation.pop();
    const duplicated = fixture("simulated");
    duplicated.shell.navigation[14] = { ...duplicated.shell.navigation[13] };
    const swapped = fixture("simulated");
    [swapped.shell.navigation[1], swapped.shell.navigation[2]] = [swapped.shell.navigation[2], swapped.shell.navigation[1]];
    for (const profile of [missing, duplicated, swapped]) expect(refusal(profile)).toMatch(/shell\.navigation/);
  });

  it("refuses a navigation row that names an unknown role", () => {
    const profile = fixture("simulated");
    profile.shell.navigation[0].roles = ["SRIH Engager"];
    expect(refusal(profile)).toMatch(/navigation/);
  });

  it("refuses a marker switch of false outside live mode", () => {
    const profile = fixture("simulated");
    profile.simulatedDataMarker = false;
    expect(refusal(profile)).toMatch(/simulatedDataMarker/);
  });
});
