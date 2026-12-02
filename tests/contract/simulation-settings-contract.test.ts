// Contract tests for contracts/simulation-settings.schema.json: FR-017, FR-029, FR-031, TM-02.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { validateAgainstContract } from "../../mocks/shared/contract-loader";
import { DEFAULT_SETTINGS_PATH } from "../../mocks/scenario-engine/environment-guard";

const SCHEMA = "specs/043-scenario-engine-and-simulation/contracts/simulation-settings.schema.json";
const settings = () => JSON.parse(readFileSync(DEFAULT_SETTINGS_PATH, "utf8")) as Record<string, unknown>;

describe("F-043 simulation settings contract", () => {
  it("FR-017 accepts the committed sim-local.json settings file", () => {
    expect(validateAgainstContract(SCHEMA, null, settings())).toEqual([]);
  });

  it("FR-029 rejects a non-loopback URL and a URL with a host name", () => {
    for (const url of ["http://203.0.113.5:3000", "http://localhost:3000", "https://127.0.0.1:3000", "http://example.com:3000"]) {
      expect(validateAgainstContract(SCHEMA, null, { ...settings(), mockControlUrl: url })).not.toEqual([]);
    }
  });

  it("FR-029 rejects a non-loopback door address and a non-loopback direct-call target", () => {
    const doors = { ...(settings().doors as object), reports: "http://10.0.0.8:4000" };
    expect(validateAgainstContract(SCHEMA, null, { ...settings(), doors })).not.toEqual([]);
    const directCallList = [{ service: "files", targetUrl: "http://files.example:4000", reason: "test" }];
    expect(validateAgainstContract(SCHEMA, null, { ...settings(), directCallList })).not.toEqual([]);
  });

  it("FR-031 rejects an undeclared property and any credential-like field", () => {
    expect(validateAgainstContract(SCHEMA, null, { ...settings(), note: "extra" })).not.toEqual([]);
    for (const field of ["apiKey", "password", "clientSecret", "bearerToken"]) {
      expect(validateAgainstContract(SCHEMA, null, { ...settings(), [field]: "x" }), field).not.toEqual([]);
    }
  });

  it("FR-026 the committed settings hold an empty direct-call list and no door address yet", () => {
    const committed = settings();
    expect(committed.directCallList).toEqual([]);
    expect(Object.values(committed.doors as object).every((door) => door === null)).toBe(true);
    expect(committed.canaryListPath).toBeNull();
    expect(committed.outputFolder).toBe(".sim-output");
  });
});
