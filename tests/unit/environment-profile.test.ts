// FR-005, FR-007, FR-009, FR-015, FR-016, FR-034, NFR-ARC-10, NFR-ARC-13, NFR-INT-05: profile loader start-up guards.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadEnvironmentProfile, parseEnvironmentProfile } from "../../services/bff/src/config/environment-profile";
import { startBackend } from "../../services/bff/src/start-backend";
import { pickupWithNoDirectory } from "../support/pickup-with-no-directory";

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
    expect(profile.schemaVersion).toBe("1.4.0"); // 1.4.0 since F-050 (CR-F050-01 C)
    expect(profile.identity.hubGroupRoles).toHaveLength(profile.identity.hubGroupIds.length);
    expect(profile.shell.navigation).toHaveLength(20); // 17 since F-033 (CR-F033-04 A), 18 since F-035 (CR-F035-05 A: the item feed), 19 since F-034 (CR-07: Access report), 20 since F-045 (CR-F045-09: Policy watch)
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

// F-009 (T005): profile 1.3.0 adds directoryPickup and jobControl. Each refusal names the setting, so the person
// fixing the file knows where to look (FR-007, FR-025, FR-027, NFR-ARC-10, NFR-001).
describe("TS-F009-HLT-04 directory pick-up and job-control settings", () => {
  const SUPPORT_GROUP = "placeholder-ust-support";

  const refusalOf = (profile: Json, supportGroupId?: string): string => {
    try {
      parseEnvironmentProfile(profile, { supportGroupId });
    } catch (error) {
      return (error as Error).message;
    }
    throw new Error("expected a refusal");
  };

  it("TS-F009-HLT-04 FR-007 loads the simulated fixture's directoryPickup with the decided values", () => {
    const profile = parseEnvironmentProfile(fixture("simulated"), { supportGroupId: SUPPORT_GROUP });
    expect(profile.directoryPickup).toMatchObject({
      everyMinutes: 15, membershipMaxAgeMinutes: 60, alertAfterMinutes: 30, callTimeLimitSeconds: 20, retryLimit: 3,
    });
    expect(profile.directoryPickup?.groupIds).toEqual(expect.arrayContaining(profile.identity.hubGroupIds));
  });

  it("TS-F009-HLT-04 FR-007 refuses everyMinutes 31, naming the setting", () => {
    const profile = fixture("simulated");
    profile.directoryPickup.everyMinutes = 31;
    expect(refusalOf(profile)).toMatch(/directoryPickup\.everyMinutes/);
  });

  it("TS-F009-HLT-04 NFR-001 refuses membershipMaxAgeMinutes 61, naming the setting", () => {
    const profile = fixture("simulated");
    profile.directoryPickup.membershipMaxAgeMinutes = 61;
    expect(refusalOf(profile)).toMatch(/directoryPickup\.membershipMaxAgeMinutes/);
  });

  it("TS-F009-HLT-04 FR-025 refuses alertAfterMinutes equal to or above membershipMaxAgeMinutes", () => {
    for (const alertAfterMinutes of [45, 50]) {
      const profile = fixture("simulated");
      profile.directoryPickup.membershipMaxAgeMinutes = 45;
      profile.directoryPickup.alertAfterMinutes = alertAfterMinutes;
      expect(refusalOf(profile), String(alertAfterMinutes)).toMatch(/directoryPickup\.alertAfterMinutes.*membershipMaxAgeMinutes/);
    }
  });

  it("TS-F009-HLT-04 FR-007 refuses a hub group missing from groupIds, naming the setting and no group id", () => {
    const profile = fixture("simulated");
    const missing = profile.identity.hubGroupIds[0] as string;
    profile.directoryPickup.groupIds = (profile.directoryPickup.groupIds as string[]).filter((id) => id !== missing);
    const message = refusalOf(profile);
    expect(message).toMatch(/directoryPickup\.groupIds.*identity\.hubGroupIds/);
    expect(message).not.toContain(missing);
  });

  it("TS-F009-HLT-04 FR-007 refuses a hubGroupRoles group missing from groupIds, naming the setting", () => {
    const profile = fixture("simulated");
    // The role-granting group of the administrators: present in both identity lists, removed only from the pick-up.
    const roleGroup = (profile.identity.hubGroupRoles as Array<{ groupId: string; roles: string[] }>)
      .find((entry) => entry.roles.includes("hub_administrator"))!.groupId;
    profile.directoryPickup.groupIds = (profile.directoryPickup.groupIds as string[]).filter((id) => id !== roleGroup);
    expect(refusalOf(profile)).toMatch(/directoryPickup\.groupIds/);
  });

  it("TS-F009-HLT-04 FR-027 refuses F-008's support group inside groupIds (Q7)", () => {
    const profile = fixture("simulated");
    profile.directoryPickup.groupIds.push(SUPPORT_GROUP);
    const message = refusalOf(profile, SUPPORT_GROUP);
    expect(message).toMatch(/directoryPickup\.groupIds.*support group/);
    expect(message).not.toContain(SUPPORT_GROUP);
  });

  it("TS-F009-HLT-04 FR-010 refuses retryLimit 6, naming the setting", () => {
    const profile = fixture("simulated");
    profile.directoryPickup.retryLimit = 6;
    expect(refusalOf(profile)).toMatch(/directoryPickup\.retryLimit/);
  });

  it("TS-F009-HLT-04 NFR-ARC-10 refuses a loopback http jobControl.baseUrl in a non-simulated profile", () => {
    const profile = fixture("sandbox");
    profile.jobControl = { baseUrl: "http://127.0.0.1:3410" };
    expect(refusalOf(profile)).toMatch(/jobControl\.baseUrl/);
  });

  it("TS-F009-HLT-04 NFR-ARC-10 refuses a jobControl.baseUrl outside the contract's pattern", () => {
    for (const baseUrl of ["http://10.0.0.5:8080", "ftp://host", "http://localhost:3410"]) {
      const profile = fixture("simulated");
      profile.jobControl = { baseUrl };
      expect(refusalOf(profile), baseUrl).toMatch(/jobControl\.baseUrl/);
    }
  });

  it("TS-F009-HLT-04 FR-007 a profile with no directoryPickup still parses (optional in the schema)", () => {
    const profile = fixture("simulated");
    delete profile.directoryPickup;
    expect(parseEnvironmentProfile(profile).directoryPickup).toBeUndefined();
  });

  it("TS-F009-HLT-04 FR-010 startBackend refuses to start with no directoryPickup (fail closed)", async () => {
    const profile = fixture("simulated");
    delete profile.directoryPickup;
    const folder = mkdtempSync(join(tmpdir(), "f009-profile-"));
    const profilePath = join(folder, "no-pickup.json");
    writeFileSync(profilePath, JSON.stringify(profile));
    await expect(startBackend({
      profilePath, port: 0, certificatePath: ".local/tls/cert.pem", keyPath: ".local/tls/key.pem", ...pickupWithNoDirectory(),
    })).rejects.toThrow(/directoryPickup/);
  });
});
