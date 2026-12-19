// F-032 T065 (T-MODE-01 to T-MODE-06; FR-024, FR-025, FR-026, FR-027, NFR-INT-05, NFR-INT-08, SIM-MCK-03, SIM-MCK-04, SIM-MCK-08,
// SIM-MCK-09, SIM-MCK-10, SIM-MCK-11, SIM-MCK-12): one setting moves CON-04 from simulated to sandbox; live is refused; a location
// that is not Australia refuses enabling; the same send works in simulated mode (the contract tests are unchanged for a person in
// sandbox); one request id is in every log; and only `general` plus the recipient id is delivered. Synthetic values only.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { teamsSettingsFromEnvironment, type TeamsRuntimeParts } from "../../connectors/teams";
import { LIST_LINK, startTeamsHarness, type TeamsHarness } from "../support/teams-connector-harness";

const parts: TeamsRuntimeParts = { serviceToken: () => "test-token-not-a-secret", isHubUser: () => true };
const simulatedEnvironment = { CON04_MODE: "simulated", CON04_LIST_LINK: LIST_LINK, CON04_TARGET_LOCATION: "Australia" };

describe("T-MODE-01 sandbox is one setting", () => {
  it("fr_024 changes only the mode and the address, and holds no credential", () => {
    const simulated = teamsSettingsFromEnvironment({ ...simulatedEnvironment, CON04_BASE_URL: "https://127.0.0.1:3455/v1.0" }, "developer", parts);
    const sandbox = teamsSettingsFromEnvironment({ ...simulatedEnvironment, CON04_MODE: "sandbox", CON04_BASE_URL: "https://127.0.0.2:3455/v1.0" }, "sandbox", parts);
    expect([simulated.mode, sandbox.mode]).toEqual(["simulated", "sandbox"]);
    expect(sandbox.baseUrl).toBe("https://127.0.0.2:3455/v1.0");
    const { mode: _a, baseUrl: _b, ...restSimulated } = simulated;
    const { mode: _c, baseUrl: _d, ...restSandbox } = sandbox;
    expect(restSandbox).toEqual(restSimulated);
    // The token is read at each call from the stand-in store; no setting holds one.
    expect(Object.values(simulated).filter((value) => typeof value === "string" && /token|secret|password/i.test(value))).toEqual([]);
  });

  it("fr_024 is simulated when no mode is set, and sandbox without an address is refused", () => {
    expect(teamsSettingsFromEnvironment({ CON04_LIST_LINK: LIST_LINK, CON04_TARGET_LOCATION: "Australia" }, "developer", parts).mode).toBe("simulated");
    expect(() => teamsSettingsFromEnvironment({ ...simulatedEnvironment, CON04_MODE: "sandbox" }, "sandbox", parts)).toThrow(/sandbox address/);
  });
});

describe("T-MODE-02 live is refused", () => {
  it.each(["developer", "simulation", "sandbox"] as const)("fr_026 live mode is refused in the %s environment", (environment) => {
    expect(() => teamsSettingsFromEnvironment({ ...simulatedEnvironment, CON04_MODE: "live" }, environment, parts)).toThrow(/Live mode is refused/);
  });

  it("fr_026 a mode that is none of the three is refused", () => {
    expect(() => teamsSettingsFromEnvironment({ ...simulatedEnvironment, CON04_MODE: "demo" }, "developer", parts)).toThrow(/simulated, sandbox or live/);
  });
});

describe("T-MODE-03 a location that is not Australia refuses enabling", () => {
  it.each([["Singapore"], [""], ["a placeholder to be confirmed"]])("fr_026 location %j refuses", (location) => {
    expect(() => teamsSettingsFromEnvironment({ ...simulatedEnvironment, CON04_TARGET_LOCATION: location }, "developer", parts)).toThrow(/Australia/);
  });

  it("fr_026 a location that is not recorded refuses", () => {
    expect(() => teamsSettingsFromEnvironment({ CON04_MODE: "simulated", CON04_LIST_LINK: LIST_LINK }, "developer", parts)).toThrow(/Australia/);
  });
});

describe("T-MODE-04 to T-MODE-06 against the mock in simulated mode", () => {
  let harness: TeamsHarness;
  beforeAll(async () => { harness = await startTeamsHarness(); });
  afterAll(async () => { await harness.close(); });

  it("fr_025 the same send the contract tests make works in simulated mode, ready for a person to run in sandbox", async () => {
    const result = await harness.connector.sendNotification({ requestId: "f032-mode-04" }, { recipient: harness.hubUsers[0], kind: "risk-escalated" });
    expect(result.status).toBe("success");
    expect((await harness.connector.health()).mode).toBe("simulated");
  });

  it("fr_027 one request id is in the mock's request log and in the connector's diagnostic", async () => {
    await harness.connector.sendNotification({ requestId: "f032-mode-05" }, { recipient: harness.hubUsers[0], kind: "owner-changed" });
    expect(harness.mock.requestLog(harness.runId).some((entry) => entry.requestId === "f032-mode-05")).toBe(true);
    expect(harness.diagnostics.some((diagnostic) => diagnostic.requestIdentifier === "f032-mode-05")).toBe(true);
  });

  it("fr_025 a send holding one field of each of the seven data classes delivers only `general` and the recipient id, and logs the drop", async () => {
    const before = harness.mock.requestLog(harness.runId).length;
    const sevenClasses = { general: "g", business: "b", report: "r", configuration: "c", technical: "t", totals: "to", "general-personal": "gp" };
    const input = { recipient: harness.hubUsers[0], kind: "position-approved" as const, ...sevenClasses };
    const result = await harness.connector.sendNotification({ requestId: "f032-mode-06" }, input);
    expect(result.status).toBe("success");
    const sent = harness.mock.requestLog(harness.runId).slice(before);
    expect(sent).toHaveLength(1);
    const text = JSON.stringify(sent[0].body);
    for (const value of Object.values(sevenClasses)) expect(text).not.toContain(`"${value}"`);
    const diagnostic = harness.diagnostics.find((entry) => entry.requestIdentifier === "f032-mode-06");
    expect(diagnostic?.omittedFieldNames.sort()).toEqual(Object.keys(sevenClasses).sort());
    // The log names the dropped fields and never their values.
    expect(JSON.stringify(diagnostic)).not.toContain('"gp"');
  });
});
