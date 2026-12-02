// Tests for the baseline items F-043 does not carry, or carries only as a boundary. Each assertion shows where the line is
// drawn, so a later feature that crosses it breaks a test. See implementation-notes.md for the carrying feature of each.
// SYN-VER-01, SIM-DIR-01, SIM-DIR-04, SIM-DIR-05, SIM-RT-05, NFR-RF-03, NFR-SEC-S09.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PACK_VERSION } from "../helpers/pack-config";
import { sharedDoorAdapters } from "../../mocks/ring-fence-probe/door-registry";
import { EnvironmentGuardError, assertSimulated, loadSimulationSettings } from "../../mocks/scenario-engine/environment-guard";

describe("F-043 baseline boundaries", () => {
  // F-008 raised the minor version again (2.2.0, SYS-010 items in the pack), so the test reads the version from the
  // configuration and checks only that it is at least one minor above F-048's 2.0.0.
  it("SYN-VER-01 the pack version is the configuration's, at least one minor above F-048's 2.0.0, and the simulation files carry it", () => {
    expect(PACK_VERSION).toMatch(/^2\.[1-9][0-9]*\.0$/);
    expect(JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")).packVersion).toBe(PACK_VERSION);
    expect(JSON.parse(readFileSync("data/synthetic/generated/simulation/simulation-cast.json", "utf8")).packVersion).toBe(PACK_VERSION);
  });

  it("SIM-DIR-01 the direct-call list is a setting and is empty by default; it stays open as SIM Q13", () => {
    expect(loadSimulationSettings().directCallList).toEqual([]);
  });

  it("SIM-DIR-04 and SIM-DIR-05 F-043 adds no direct call of its own: the only route is identity, through the proxy", () => {
    const settings = loadSimulationSettings();
    expect(settings.directCallList).toHaveLength(0);
    expect(settings.identityServiceMockUrl).toBeNull();
  });

  it("SIM-RT-05 sandbox play is not built: environment mode sandbox is refused, and sandbox play has no owner yet (O3)", () => {
    expect(() => assertSimulated("sandbox")).toThrow(EnvironmentGuardError);
  });

  it("NFR-RF-03 F-043 registers no door adapter: each door's feature (F-006, F-008 and the others) does", () => {
    expect(sharedDoorAdapters.size).toBe(0);
  });

  it("NFR-SEC-S09 tenant checks are out of scope: the settings hold no tenant, directory or subscription setting", () => {
    expect(Object.keys(loadSimulationSettings()).sort()).toEqual([
      "canaryListPath", "directCallList", "doors", "identityServiceMockUrl", "mockControlUrl", "outputFolder", "proxyPort", "scenarioEnginePort", "siemReadUrl",
    ]);
  });
});
