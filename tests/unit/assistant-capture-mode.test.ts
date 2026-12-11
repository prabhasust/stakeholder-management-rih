// F-020 T024 (TS T-MODE-01; FR-031, NFR-AI-01, NFR-AI-09, NFR-004, NFR-INT-02, SIM-MCK-11): the modes of CON-11 for the capture
// operation. In sandbox the connector refuses to start unless six conditions are recorded by a person: the four of F-019
// (location Australia, cross-region movement off, the permission approved, an AI spend cap in force) and two of F-020 (the
// log writer's control verified, T-SBX-03; the NFR-AI-12 approval). Each unmet one is named. Live is refused. Simulated mode
// needs none of them. Written before T025: it fails until the two conditions are read.
import { describe, expect, it } from "vitest";
import { createAssistantConnector } from "../../connectors/assistant/index";
import { AssistantSettingsError, readAssistantSettings } from "../../connectors/assistant/settings";

const SANDBOX_READY = {
  CON11_MODE: "sandbox",
  CON11_SANDBOX_URL: "https://sandbox.example.test",
  CON11_REQUEST_LIMIT: "10",
  CON11_PROCESSING_LOCATION: "Australia",
  CON11_CROSS_REGION_MOVEMENT_OFF: "true",
  CON11_PERMISSION_APPROVED: "true",
  CON11_SPEND_CAP_IN_FORCE: "true",
  CON11_LOG_WRITER_CONTROL_VERIFIED: "true",
  CON11_NFR_AI_12_APPROVED: "true",
};

/** The six conditions and the one wrong value each can hold. */
const CONDITIONS: Array<[keyof typeof SANDBOX_READY, string]> = [
  ["CON11_PROCESSING_LOCATION", "Elsewhere"],
  ["CON11_CROSS_REGION_MOVEMENT_OFF", "false"],
  ["CON11_PERMISSION_APPROVED", "false"],
  ["CON11_SPEND_CAP_IN_FORCE", "false"],
  ["CON11_LOG_WRITER_CONTROL_VERIFIED", "false"],
  ["CON11_NFR_AI_12_APPROVED", "false"],
];

const startError = (variables: Record<string, string | undefined>): string => {
  try {
    createAssistantConnector({ variables });
  } catch (error) {
    expect(error).toBeInstanceOf(AssistantSettingsError);
    return (error as Error).message;
  }
  return "";
};

describe("T-MODE-01 sandbox needs all six conditions, and each unmet one is named", () => {
  it("fr_031 starts in sandbox when all six are recorded", () => {
    expect(readAssistantSettings(SANDBOX_READY).mode).toBe("sandbox");
    expect(startError(SANDBOX_READY)).toBe("");
  });

  for (const [variable, wrong] of CONDITIONS) {
    it(`nfr_ai_09 ${variable} missing alone: the connector refuses at start and names it, and no other`, () => {
      const message = startError({ ...SANDBOX_READY, [variable]: undefined });
      expect(message).toContain(variable);
      for (const [other] of CONDITIONS.filter(([name]) => name !== variable)) expect(message, other).not.toContain(other);
    });

    it(`nfr_ai_09 ${variable} holding ${wrong} alone: the connector refuses at start and names it`, () => {
      expect(startError({ ...SANDBOX_READY, [variable]: wrong })).toContain(variable);
    });
  }

  it("fr_031 with none recorded, every one of the six is named", () => {
    const message = startError({ CON11_MODE: "sandbox", CON11_SANDBOX_URL: SANDBOX_READY.CON11_SANDBOX_URL, CON11_REQUEST_LIMIT: SANDBOX_READY.CON11_REQUEST_LIMIT });
    for (const [variable] of CONDITIONS) expect(message, variable).toContain(variable);
  });

  it("fr_031 every unmet condition is named together when several are unmet", () => {
    const message = startError({ ...SANDBOX_READY, CON11_LOG_WRITER_CONTROL_VERIFIED: undefined, CON11_NFR_AI_12_APPROVED: "no", CON11_SPEND_CAP_IN_FORCE: undefined });
    for (const variable of ["CON11_LOG_WRITER_CONTROL_VERIFIED", "CON11_NFR_AI_12_APPROVED", "CON11_SPEND_CAP_IN_FORCE"]) expect(message, variable).toContain(variable);
    expect(message).not.toContain("CON11_PERMISSION_APPROVED");
  });

  it("nfr_int_02 the mock's run credential is still refused in sandbox", () => {
    expect(startError({ ...SANDBOX_READY, CON11_MOCK_RUN_CREDENTIAL: "MOCK-TOKEN-x" })).toContain("CON11_MOCK_RUN_CREDENTIAL");
  });
});

describe("T-MODE-01 live is refused, and simulated mode needs none of the conditions", () => {
  it("fr_031 live is refused at start with every condition recorded", () => {
    expect(startError({ ...SANDBOX_READY, CON11_MODE: "live" })).toMatch(/live/i);
  });

  it("sim_mck_11 simulated mode starts with none of the six set", () => {
    expect(startError({ CON11_MODE: "simulated" })).toBe("");
    expect(createAssistantConnector({ variables: {} }).capabilities().status).toBe("success");
  });
});
