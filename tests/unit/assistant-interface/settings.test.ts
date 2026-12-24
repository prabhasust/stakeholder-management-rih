// T016 (F-029; FR-012, FR-026, FR-027, NFR-002, NFR-INT-02, NFR-INT-12, NFR-AI-09, NFR-AI-11, NFR-AI-12, SIM-MCK-08, SIM-MCK-11,
// SIM-CON-09): the CON18_* settings of data-model section 8, read once at start. Simulated is the default. Sandbox is refused
// until a person has recorded every condition, and each unmet one is named. Live is refused unless the environment is a client's
// and the certification is recorded. A processing location outside Australia is refused in every mode. A refusal never prints
// a value. Written before the settings exist: it fails until T018 builds them. Synthetic values only.
//   T-MODE-01 default and conditions     T-MODE-02 location        T-MODE-03 live and certification
//   T-WRITE-03 nothing switches on update by chat
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { InterfaceSettingsError, readInterfaceSettings } from "../../../services/bff/src/assistant-interface/settings";
import { seededSettingRecords } from "../../support/seeded-access-settings";

/** Test-only records of every condition a person would record before sandbox (data-model section 8). */
const SANDBOX_READY = {
  CON18_MODE: "sandbox",
  CON18_PROCESSING_LOCATION: "Australia",
  CON18_APPROVAL_NFR_INT_02: "recorded",
  CON18_APPROVAL_NFR_AI_11: "recorded",
  CON18_APPROVAL_NFR_AI_12: "recorded",
  CON18_E09_REVIEW: "recorded",
  CON18_KEEPING_DECISION: "recorded",
  CON18_SPEND_CAP_IN_FORCE: "true",
};

/** The seven conditions of sandbox and live, each with one wrong value it can hold. */
const CONDITIONS: Array<[keyof typeof SANDBOX_READY, string]> = [
  ["CON18_PROCESSING_LOCATION", "Atlantis-test-value"],
  ["CON18_APPROVAL_NFR_INT_02", "pending"],
  ["CON18_APPROVAL_NFR_AI_11", "pending"],
  ["CON18_APPROVAL_NFR_AI_12", "pending"],
  ["CON18_E09_REVIEW", "pending"],
  ["CON18_KEEPING_DECISION", "pending"],
  ["CON18_SPEND_CAP_IN_FORCE", "false"],
];

const LIVE_READY = { ...SANDBOX_READY, CON18_MODE: "live", CON18_ENVIRONMENT_KIND: "client", CON18_CERTIFICATION: "recorded" };

/** The refusal message, or an empty text when the settings were accepted. */
const refusalOf = (variables: Record<string, string | undefined>): string => {
  try {
    readInterfaceSettings(variables);
  } catch (error) {
    expect(error).toBeInstanceOf(InterfaceSettingsError);
    return (error as Error).message;
  }
  return "";
};

describe("T-MODE-01 [FR-012] the default is simulated, and sandbox needs every condition recorded", () => {
  it("with nothing set the mode is simulated, in a simulation environment, with the simulated processing location", () => {
    const settings = readInterfaceSettings({});
    expect(settings.mode).toBe("simulated");
    expect(settings.environmentKind).toBe("simulation");
    expect(settings.processingLocation).toBe("Australia (developer workstation or build pipeline)");
  });

  it("simulated needs none of the conditions, whatever they hold", () => {
    expect(refusalOf({ CON18_MODE: "simulated", CON18_APPROVAL_NFR_INT_02: "pending", CON18_SPEND_CAP_IN_FORCE: "false" })).toBe("");
  });

  it("sandbox with test-only records of every condition is accepted", () => {
    expect(refusalOf(SANDBOX_READY)).toBe("");
    expect(readInterfaceSettings(SANDBOX_READY).mode).toBe("sandbox");
    expect(readInterfaceSettings(SANDBOX_READY).processingLocation).toBe("Australia");
  });

  it("the same package serves both modes: only the setting changes the result", () => {
    const simulated = readInterfaceSettings({});
    const sandbox = readInterfaceSettings(SANDBOX_READY);
    expect({ ...sandbox, mode: simulated.mode, processingLocation: simulated.processingLocation }).toEqual(simulated);
  });

  it.each(CONDITIONS)("sandbox with %s missing alone is refused, names it and no other condition", (variable) => {
    const message = refusalOf({ ...SANDBOX_READY, [variable]: undefined });
    expect(message).toContain(variable);
    for (const [other] of CONDITIONS.filter(([name]) => name !== variable)) expect(message, other).not.toContain(other);
  });

  it.each(CONDITIONS)("sandbox with %s holding a wrong value alone is refused, names it, and never prints the value", (variable, wrong) => {
    const message = refusalOf({ ...SANDBOX_READY, [variable]: wrong });
    expect(message).toContain(variable);
    expect(message).not.toContain(wrong);
  });

  it("with no condition recorded, every one is named", () => {
    const message = refusalOf({ CON18_MODE: "sandbox" });
    for (const [variable] of CONDITIONS) expect(message, variable).toContain(variable);
  });

  it("a mode that is not simulated, sandbox or live is refused without printing it", () => {
    const message = refusalOf({ CON18_MODE: "pretend-mode" });
    expect(message).toContain("CON18_MODE");
    expect(message).not.toContain("pretend-mode");
  });
});

describe("T-MODE-02 [FR-026, NFR-002] a processing location outside Australia refuses the start in every mode", () => {
  it.each(["simulated", "sandbox", "live"])("%s with a location outside Australia is refused, naming the setting and not the value", (mode) => {
    const variables = { ...LIVE_READY, CON18_MODE: mode, CON18_PROCESSING_LOCATION: "Elsewhere-test-value" };
    const message = refusalOf(variables);
    expect(message).toContain("CON18_PROCESSING_LOCATION");
    expect(message).not.toContain("Elsewhere-test-value");
  });

  it("simulated with a location outside Australia and nothing else set is still refused", () => {
    expect(refusalOf({ CON18_PROCESSING_LOCATION: "Elsewhere-test-value" })).toContain("CON18_PROCESSING_LOCATION");
  });

  it("an empty location is not Australia: sandbox refuses it", () => {
    expect(refusalOf({ ...SANDBOX_READY, CON18_PROCESSING_LOCATION: "" })).toContain("CON18_PROCESSING_LOCATION");
  });
});

describe("T-MODE-03 [FR-027] live is refused unless the environment is a client's and the certification is recorded", () => {
  it("live in a simulation environment is refused even with every condition and the certification recorded", () => {
    expect(refusalOf({ ...LIVE_READY, CON18_ENVIRONMENT_KIND: "simulation" })).toContain("CON18_ENVIRONMENT_KIND");
    // The kind is not set at all: the default is simulation, so live is refused.
    const { CON18_ENVIRONMENT_KIND: _kind, ...withoutKind } = LIVE_READY;
    expect(refusalOf(withoutKind)).toContain("CON18_ENVIRONMENT_KIND");
  });

  it("live in a client environment with everything but the certification is refused, naming only the certification", () => {
    const { CON18_CERTIFICATION: _certification, ...withoutCertification } = LIVE_READY;
    const message = refusalOf(withoutCertification);
    expect(message).toContain("CON18_CERTIFICATION");
    for (const [variable] of CONDITIONS) expect(message, variable).not.toContain(variable);
    expect(refusalOf({ ...LIVE_READY, CON18_CERTIFICATION: "pending" })).toContain("CON18_CERTIFICATION");
  });

  it("an environment kind that is not simulation or client is refused without printing it", () => {
    const message = refusalOf({ ...LIVE_READY, CON18_ENVIRONMENT_KIND: "somewhere-else" });
    expect(message).toContain("CON18_ENVIRONMENT_KIND");
    expect(message).not.toContain("somewhere-else");
  });
});

describe("T-WRITE-03 [FR-013] nothing switches on update by chat", () => {
  it("the CON18 settings hold no name about writing, updating, changing or chat", () => {
    const names = [...new Set(readFileSync("services/bff/src/assistant-interface/settings.ts", "utf8").match(/CON18_[A-Z0-9_]+/g) ?? [])];
    expect(names.length).toBeGreaterThanOrEqual(8);
    expect(names.filter((name) => /WRITE|UPDATE|CHANGE|EDIT|CHAT|SWITCH/.test(name))).toEqual([]);
  });

  it("the profile schema's assistantInterface holds only the approved list, and no property of the schema names a write by chat", () => {
    const schema = JSON.parse(readFileSync("specs/010-web-app-shell/contracts/environment-profile.schema.json", "utf8")) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- a schema is read by name
    expect(Object.keys(schema.properties.assistantInterface.properties)).toEqual(["approvedAssistants"]);
    const propertyNames = new Set<string>();
    const collect = (value: unknown): void => {
      if (Array.isArray(value)) value.forEach(collect);
      else if (value !== null && typeof value === "object") {
        for (const [key, inner] of Object.entries(value)) {
          if (key === "properties" && inner !== null && typeof inner === "object") Object.keys(inner).forEach((name) => propertyNames.add(name));
          collect(inner);
        }
      }
    };
    collect(schema);
    expect([...propertyNames].filter((name) => /updateByChat|writeByChat|chatWrite|chatUpdate|allowWrite|writeBack/i.test(name))).toEqual([]);
  });

  it("no settings row names the interface and a way to write or update", () => {
    const keys = seededSettingRecords().map((record) => String(record.key));
    expect(keys.length).toBeGreaterThan(0);
    expect(keys.filter((key) => /(assistant-interface|assistantinterface|con18|con-18)/i.test(key) && /(write|update|change|edit|chat)/i.test(key))).toEqual([]);
  });
});
