// T004 (a), T-MODE-02: the assistant connector's settings (data-model §12; FR-014, FR-023, SIM-CON-07, NFR-INT-05).
// Live is refused when the settings are read; simulated starts with no sandbox flag set; the attempt limit and the
// address are checked. The sandbox conditions are in tests/security/assistant-mode.test.ts.
import { describe, expect, it } from "vitest";
import { AssistantSettingsError, readAssistantSettings } from "../../connectors/assistant/settings";

describe("T-MODE-02 live mode is refused when the settings are read", () => {
  it("refuses CON11_MODE=live with a plain reason", () => {
    expect(() => readAssistantSettings({ CON11_MODE: "live" })).toThrow(AssistantSettingsError);
    expect(() => readAssistantSettings({ CON11_MODE: "live" })).toThrow(/live/i);
  });

  it("refuses a mode it does not know", () => {
    expect(() => readAssistantSettings({ CON11_MODE: "production" })).toThrow(/CON11_MODE/);
  });
});

describe("simulated mode, the build's mode", () => {
  it("starts with none of the sandbox flags set, on the loopback mock address", () => {
    const settings = readAssistantSettings({});
    expect(settings.mode).toBe("simulated");
    expect(settings.baseUrl).toBe("https://127.0.0.1:3447");
  });

  it("uses the limits of the connector specification §6 by default", () => {
    const settings = readAssistantSettings({});
    expect(settings.attemptTimeoutMilliseconds).toBe(20_000);
    expect(settings.questionBudgetMilliseconds).toBe(28_000);
    expect(settings.retryLimit).toBe(1);
    expect(settings.breakerFailureThreshold).toBe(5);
    expect(settings.breakerOpenMilliseconds).toBe(30_000);
    expect(settings.requestLimit).toEqual({ requests: 1000, unit: "second" });
    expect(settings.minTlsVersion).toBe("TLSv1.2");
  });

  it("gives the data-class filter Australia: the mock is on loopback on this machine (data-model §12)", () => {
    expect(readAssistantSettings({ CON11_PROCESSING_LOCATION: undefined }).processingLocation).toBe("Australia");
  });

  it("keeps the mock run credential when it is set", () => {
    expect(readAssistantSettings({ CON11_MOCK_RUN_CREDENTIAL: "MOCK-TOKEN-run" }).mockRunCredential).toBe("MOCK-TOKEN-run");
  });
});

describe("the attempt limit is 1,000 to 25,000 ms", () => {
  it("accepts the slow-mode test value of 8,000 ms", () => {
    expect(readAssistantSettings({ CON11_ATTEMPT_TIMEOUT_MS: "8000" }).attemptTimeoutMilliseconds).toBe(8000);
  });

  it.each(["999", "25001", "0", "-5", "ten", "8000.5"])("refuses %s", (value) => {
    expect(() => readAssistantSettings({ CON11_ATTEMPT_TIMEOUT_MS: value })).toThrow(/CON11_ATTEMPT_TIMEOUT_MS/);
  });
});

describe("addresses are https only", () => {
  it("refuses an http:// simulated address", () => {
    expect(() => readAssistantSettings({ CON11_SIMULATED_URL: "http://127.0.0.1:3447" })).toThrow(/https/);
  });

  it("refuses an http:// sandbox address", () => {
    expect(() => readAssistantSettings({
      CON11_MODE: "sandbox", CON11_SANDBOX_URL: "http://sandbox.example.test", CON11_PROCESSING_LOCATION: "Australia",
      CON11_CROSS_REGION_MOVEMENT_OFF: "true", CON11_PERMISSION_APPROVED: "true", CON11_SPEND_CAP_IN_FORCE: "true",
      CON11_LOG_WRITER_CONTROL_VERIFIED: "true", CON11_NFR_AI_12_APPROVED: "true", CON11_REQUEST_LIMIT: "10",
    })).toThrow(/https/);
  });
});
