// T028 (settings half): the settings of CON-15 and CON-16 refuse what they must before any call exists to make
// (FR-008, FR-014, FR-018, NFR-001; T-MODE-01, T-MODE-02, T-LOC-01, T-SRC-01). Plain functions, no listener.
// The cases that call a port (no request, no credential asked for) are in tests/security/public-sources-outbound.test.ts.
import { describe, expect, it } from "vitest";
import {
  checkSource, decideMode, parsePublicSourcesSettings, readPublicSourcesSettings, SIMULATION_SETTINGS_PATH,
  type ApprovedSource,
} from "../../connectors/public-sources/settings";

const feedsSource: ApprovedSource = {
  sourceId: "SYS-013-feeds-mock",
  baseAddress: "http://127.0.0.1:3452",
  processingLocation: "Australia",
  locationDescription: "loopback on the developer workstation or CI runner",
};
const sourceAt = (baseAddress: string, processingLocation = "Australia"): ApprovedSource =>
  ({ sourceId: "SYS-013-feeds-mock", baseAddress, processingLocation });

describe("T-MODE-01 live is refused in a simulation environment (FR-014, NFR-001)", () => {
  it("fr_014 live in the developer environment is not enabled, with a reason", () => {
    const decision = decideMode("developer", "live");
    expect(decision.enabled).toBe(false);
    expect(decision.enabled === false && decision.reason).toMatch(/live/i);
  });

  it("fr_014 live in the simulation environment is not enabled", () => {
    expect(decideMode("simulation", "live").enabled).toBe(false);
  });

  it("fr_014 simulated is enabled in the developer environment", () => {
    expect(decideMode("developer", "simulated")).toEqual({ enabled: true, mode: "simulated" });
  });
});

describe("T-MODE-02 only simulated and live are valid; sandbox does not exist (FR-014, SIM-SBX-03)", () => {
  it("fr_014 sandbox is not enabled and the reason names SIM-SBX-03", () => {
    const decision = decideMode("developer", "sandbox");
    expect(decision.enabled).toBe(false);
    expect(decision.enabled === false && decision.reason).toContain("SIM-SBX-03");
  });

  it("fr_014 a word that is no mode is not enabled", () => {
    expect(decideMode("developer", "fast").enabled).toBe(false);
  });

  it("fr_014 a settings file that says sandbox does not pass the schema", () => {
    const file = { settingsVersion: "1.0.0", connectors: { "CON-15": { mode: "sandbox", approvedSources: [] }, "CON-16": { mode: "simulated", approvedSources: [] } } };
    expect(() => parsePublicSourcesSettings(file)).toThrow(/mode/);
  });
});

describe("T-LOC-01 a source is enabled only when its location is exactly Australia (FR-018)", () => {
  it("fr_018 Australia enables the source", () => {
    expect(checkSource([sourceAt("http://127.0.0.1:3452")], "SYS-013-feeds-mock").ok).toBe(true);
  });

  it.each(["Australia and Singapore", "australia", "Australia (loopback)"])("fr_018 '%s' does not enable it", (location) => {
    const check = checkSource([sourceAt("http://127.0.0.1:3452", location)], "SYS-013-feeds-mock");
    expect(check).toMatchObject({ ok: false, reason: "connector_disabled" });
  });
});

describe("T-SRC-01 the approved list and the address rule (FR-008, FR-014)", () => {
  it("fr_008 a source that is not on the list is source_not_approved", () => {
    expect(checkSource([feedsSource], "SYS-099-unknown")).toMatchObject({ ok: false, reason: "source_not_approved" });
  });

  it("fr_008 an empty list approves nothing", () => {
    expect(checkSource([], "SYS-013-feeds-mock")).toMatchObject({ ok: false, reason: "source_not_approved" });
  });

  it.each([
    "http://127.0.0.1:80@other.example/",
    "http://localhost:3452",
    "http://other.example/",
    "https://user:pass@gov-sim.example/",
  ])("fr_014 the listed address %s is connector_disabled", (address) => {
    expect(checkSource([sourceAt(address)], "SYS-013-feeds-mock")).toMatchObject({ ok: false, reason: "connector_disabled" });
  });

  it("fr_014 https on a host and plain http on 127.0.0.1 are accepted, and the parsed address is returned", () => {
    const loopback = checkSource([feedsSource], "SYS-013-feeds-mock");
    expect(loopback.ok && loopback.baseUrl.origin).toBe("http://127.0.0.1:3452");
    expect(checkSource([sourceAt("https://feeds.gov-sim.example")], "SYS-013-feeds-mock").ok).toBe(true);
  });
});

describe("the settings file (FR-008, FR-014, FR-018; data-model section 7)", () => {
  it("fr_008 the simulation file lists the feeds mock for CON-15 and the portal mock for CON-16, both simulated", () => {
    const settings = readPublicSourcesSettings(SIMULATION_SETTINGS_PATH);
    expect(settings.connectors["CON-15"].mode).toBe("simulated");
    expect(settings.connectors["CON-16"].mode).toBe("simulated");
    expect(settings.connectors["CON-15"].approvedSources).toEqual([feedsSource]);
    expect(settings.connectors["CON-16"].approvedSources).toEqual([{
      sourceId: "SYS-023-portal-mock",
      baseAddress: "http://127.0.0.1:3450",
      processingLocation: "Australia",
      locationDescription: "loopback on the developer workstation or CI runner",
    }]);
  });

  it("fr_014 a settings file with an added field is refused", () => {
    const settings = JSON.parse(JSON.stringify(readPublicSourcesSettings(SIMULATION_SETTINGS_PATH))) as Record<string, unknown>;
    settings.addedField = "x";
    expect(() => parsePublicSourcesSettings(settings)).toThrow(/addedField/);
  });
});
