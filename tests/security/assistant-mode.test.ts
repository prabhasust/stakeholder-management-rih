// T004 (a), T-MODE-03, SC-015: sandbox is refused until all four conditions are recorded (FR-014, FR-015, FR-023;
// OI-01, OI-02, OI-05, A-11; NFR-AI-01, NFR-AI-09). Each missing condition is named. The mock run credential is
// refused in sandbox, so it can never reach the real service (CF-19).
import { describe, expect, it } from "vitest";
import { readAssistantSettings } from "../../connectors/assistant/settings";

const SANDBOX_READY = {
  CON11_MODE: "sandbox",
  CON11_SANDBOX_URL: "https://sandbox.example.test",
  CON11_REQUEST_LIMIT: "10",
  CON11_PROCESSING_LOCATION: "Australia",
  CON11_CROSS_REGION_MOVEMENT_OFF: "true",
  CON11_PERMISSION_APPROVED: "true",
  CON11_SPEND_CAP_IN_FORCE: "true",
  // F-020 (CR-F020-02) adds two conditions for the capture operation; assistant-capture-mode.test.ts tests them one by one.
  CON11_LOG_WRITER_CONTROL_VERIFIED: "true",
  CON11_NFR_AI_12_APPROVED: "true",
};

const CONDITIONS: Array<[keyof typeof SANDBOX_READY, string]> = [
  ["CON11_PROCESSING_LOCATION", "Australia"],
  ["CON11_CROSS_REGION_MOVEMENT_OFF", "true"],
  ["CON11_PERMISSION_APPROVED", "true"],
  ["CON11_SPEND_CAP_IN_FORCE", "true"],
  ["CON11_LOG_WRITER_CONTROL_VERIFIED", "true"],
  ["CON11_NFR_AI_12_APPROVED", "true"],
];

describe("T-MODE-03 sandbox needs all four conditions", () => {
  it("starts in sandbox when all four are met", () => {
    const settings = readAssistantSettings(SANDBOX_READY);
    expect(settings.mode).toBe("sandbox");
    expect(settings.baseUrl).toBe("https://sandbox.example.test");
    expect(settings.processingLocation).toBe("Australia");
  });

  for (const [variable] of CONDITIONS) {
    it(`refuses sandbox when only ${variable} is missing, naming it`, () => {
      const settings = { ...SANDBOX_READY, [variable]: undefined };
      expect(() => readAssistantSettings(settings)).toThrow(variable);
    });
  }

  for (const [variable, met] of CONDITIONS) {
    it(`refuses sandbox when ${variable} holds a value other than ${met}`, () => {
      const settings = { ...SANDBOX_READY, [variable]: met === "true" ? "false" : "Elsewhere" };
      expect(() => readAssistantSettings(settings)).toThrow(variable);
    });
  }

  it("names every missing condition when none is set", () => {
    const { CON11_MODE, CON11_SANDBOX_URL, CON11_REQUEST_LIMIT } = SANDBOX_READY;
    let message = "";
    try {
      readAssistantSettings({ CON11_MODE, CON11_SANDBOX_URL, CON11_REQUEST_LIMIT });
    } catch (error) {
      message = (error as Error).message;
    }
    for (const [variable] of CONDITIONS) expect(message).toContain(variable);
  });

  it("refuses sandbox with no sandbox address", () => {
    expect(() => readAssistantSettings({ ...SANDBOX_READY, CON11_SANDBOX_URL: undefined })).toThrow(/CON11_SANDBOX_URL/);
  });

  it("refuses sandbox with no request limit: the sandbox value comes from the vendor's limits, set by a person", () => {
    expect(() => readAssistantSettings({ ...SANDBOX_READY, CON11_REQUEST_LIMIT: undefined })).toThrow(/CON11_REQUEST_LIMIT/);
  });

  it("refuses sandbox when the mock run credential is set", () => {
    expect(() => readAssistantSettings({ ...SANDBOX_READY, CON11_MOCK_RUN_CREDENTIAL: "MOCK-TOKEN-x" })).toThrow(/CON11_MOCK_RUN_CREDENTIAL/);
  });

  it("still starts simulated mode with none of the four set", () => {
    expect(readAssistantSettings({ CON11_MODE: "simulated" }).mode).toBe("simulated");
  });
});
