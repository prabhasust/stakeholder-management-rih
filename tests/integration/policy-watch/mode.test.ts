// F-045 T085 (T-MODE-01; FR-013, NFR-001, NFR-INT-02, NFR-INT-05, SIM-MCK-08, SIM-ENV-04, SIM-ENV-05, US4-7): the policy watch is built for simulated mode only. With CON-15 or
// CON-16 set to live in a simulation environment the start refuses and no job is made; sandbox is refused with the SIM-SBX-03 reason. The check is F-037's `decideMode`.
import { describe, expect, it } from "vitest";
import { readPublicSourcesSettings } from "../../../connectors/public-sources/settings";
import type { StartedRecordsMock } from "../../../scripts/simulated-access-services";
import { createSimulatedPolicyWatch, type SimulatedPolicyWatchInput } from "../../../scripts/simulated-policy-watch";

// A plain placeholder: the mode check refuses before any call, so no value is ever sent.
const NOT_USED = "test-only";

// The mode check comes before any connector is built or any call is made, so the started mocks are not needed to prove a refusal.
const input = (connectorModes?: SimulatedPolicyWatchInput["connectorModes"]): SimulatedPolicyWatchInput => ({
  records: { baseUrl: "https://127.0.0.1:1", certificatePem: "", run: { policyWatchToken: NOT_USED } } as unknown as StartedRecordsMock,
  feeds: { url: "http://127.0.0.1:1", credential: NOT_USED },
  now: () => new Date("2026-12-18T02:00:00Z"),
  connectorModes,
});

describe("T-MODE-01 live and sandbox are refused for the watch's two connectors (fr_013, nfr_001, us4_7)", () => {
  it.each([
    ["CON-15 live", { "CON-15": "live", "CON-16": "simulated" }, /live/i, "CON-15"],
    ["CON-16 live", { "CON-15": "simulated", "CON-16": "live" }, /live/i, "CON-16"],
    ["both live", { "CON-15": "live", "CON-16": "live" }, /live/i, "CON-15"],
    ["CON-15 sandbox", { "CON-15": "sandbox", "CON-16": "simulated" }, /SIM-SBX-03/, "CON-15"],
    ["CON-16 sandbox", { "CON-15": "simulated", "CON-16": "sandbox" }, /SIM-SBX-03/, "CON-16"],
    ["a mode that is neither", { "CON-15": "simulated", "CON-16": "demo" }, /not simulated or live/, "CON-16"],
  ] as const)("us4_7 %s: the start is refused with the reason and names the connector, and no job is made", (_name, modes, reason, connector) => {
    let made: unknown;
    expect(() => { made = createSimulatedPolicyWatch(input({ ...modes })); }).toThrow(reason);
    expect(() => createSimulatedPolicyWatch(input({ ...modes }))).toThrow(connector);
    expect(made).toBeUndefined();
  });

  it("us4_7 with both connectors simulated the pieces of the job are made", () => {
    const made = createSimulatedPolicyWatch(input({ "CON-15": "simulated", "CON-16": "simulated" }));
    expect(typeof made.feeds).toBe("function");
    expect(typeof made.settings).toBe("function");
  });

  it("us4_7 with no modes given, the modes are those of F-037's settings file, which are simulated", () => {
    const settings = readPublicSourcesSettings();
    expect([settings.connectors["CON-15"].mode, settings.connectors["CON-16"].mode]).toEqual(["simulated", "simulated"]);
    expect(() => createSimulatedPolicyWatch(input())).not.toThrow();
  });
});
