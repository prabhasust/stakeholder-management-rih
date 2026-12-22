// F-010 FR-011, FR-018, FR-022, NFR-INT-02, NFR-INT-05: the fixture profiles the shell tests load.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { compileJsonSchema, F010_CONTRACT_FOLDER } from "../helpers/contract-validator";

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- the test reads nested fixture fields

const read = (name: string): Json =>
  JSON.parse(readFileSync(`tests/fixtures/environment-profiles/${name}.json`, "utf8")) as Json;

const validate = compileJsonSchema("environment-profile.schema.json", F010_CONTRACT_FOLDER);

/** Fixtures that may break the schema, and only in `mode` (the web build reads mode unchecked, R-06). */
const MODE_BREAKERS = ["web-mode-missing", "web-mode-unrecognised", "web-mode-sandbox"];
const ALL_FIXTURES = ["simulated", "sandbox", "second-brand", ...MODE_BREAKERS];

describe("F-010 fixture profiles", () => {
  for (const name of ["simulated", "sandbox", "second-brand"]) {
    it(`${name} validates against the 1.1.0 schema`, () => {
      expect(validate(read(name))).toBe(true);
    });
  }

  for (const name of MODE_BREAKERS) {
    it(`${name} differs from the simulated fixture only in the mode field`, () => {
      const profile = read(name);
      const simulated = read("simulated");
      const { mode: brokenMode, ...restOfBroken } = profile;
      const { mode: simulatedMode, ...restOfSimulated } = simulated;
      expect(simulatedMode).toBe("simulated");
      expect(restOfBroken).toEqual(restOfSimulated);
      expect(brokenMode).not.toBe("simulated");
    });
  }

  it("web-mode-missing has no mode field and web-mode-unrecognised has the text Live", () => {
    expect("mode" in read("web-mode-missing")).toBe(false);
    expect(read("web-mode-unrecognised").mode).toBe("Live");
    expect(read("web-mode-sandbox").mode).toBe("sandbox");
  });

  it("no fixture has the mode live", () => {
    for (const name of ALL_FIXTURES) expect(read(name).mode, name).not.toBe("live");
  });

  it("every hub group id appears exactly once in hubGroupRoles", () => {
    for (const name of ALL_FIXTURES) {
      const { hubGroupIds, hubGroupRoles } = read(name).identity as { hubGroupIds: string[]; hubGroupRoles: Array<{ groupId: string }> };
      expect(hubGroupRoles.map((row) => row.groupId).sort(), name).toEqual([...hubGroupIds].sort());
    }
  });

  it("every shell content value is a placeholder", () => {
    for (const name of ALL_FIXTURES) {
      const shell = read(name).shell as Json;
      const statuses = [
        shell.appName.status,
        shell.logo.altText.status,
        shell.help.status,
        shell.supportContact.status,
        shell.privacyNotice.status,
        shell.acknowledgementOfCountry.status,
      ];
      expect(statuses.every((status) => status === "placeholder"), name).toBe(true);
    }
  });

  // F-035 (CR-F035-05 A, T043) adds the `feed` item: 17 catalogue items became 18; F-034 (CR-07) adds Access report: 19; F-045 (CR-F045-09) adds Policy watch: 20.
  it("the shell navigation holds the 20 catalogue items once each (17 since F-033 CR-F033-04 A, 18 since F-035, 19 since F-034 CR-07, 20 since F-045 CR-F045-09)", () => {
    const keys = (read("simulated").shell.navigation as Array<{ itemKey: string }>).map((row) => row.itemKey);
    expect(keys).toHaveLength(20);
    expect(new Set(keys).size).toBe(20);
  });

  it("second-brand changes the app name, the logo alt text and one colour in each value set", () => {
    const first = read("simulated").shell as Json;
    const second = read("second-brand").shell as Json;
    expect(second.appName.value).not.toBe(first.appName.value);
    expect(second.logo.altText.value).not.toBe(first.logo.altText.value);
    for (const set of ["light", "dark", "contrast"]) {
      const overrides = second.theme?.[set] as Json | undefined;
      // F-050 CR-F050-01 C: the second brand also overrides the new border, avatar and chart colours, all colours.
      expect(Object.keys(overrides ?? {}), set).toContain("color.brand.primary");
      for (const name of Object.keys(overrides ?? {})) expect(name, set).toMatch(/^color\./);
    }
  });

  it("uses simulation domains only, never a real address", () => {
    for (const name of ALL_FIXTURES) {
      const text = JSON.stringify(read(name).shell);
      const hosts = [...text.matchAll(/https?:\/\/([^/"\s]+)/g)].map((match) => match[1]);
      for (const host of hosts) expect(host, name).toMatch(/\.example$/);
    }
  });
});
