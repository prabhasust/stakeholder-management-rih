// Unit tests for the environment guard: FR-017, FR-029, SIM-ENV-04, SIM-MCK-08, TM-02, TM-10.
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  EnvironmentGuardError,
  assertLoopbackUrl,
  assertSimulated,
  loadSimulationSettings,
} from "../../mocks/scenario-engine/environment-guard";

function refusal(run: () => void): EnvironmentGuardError {
  try { run(); } catch (error) { return error as EnvironmentGuardError; }
  throw new Error("expected a refusal");
}

describe("F-043 environment guard", () => {
  it("FR-017 refuses sandbox and live with code environment_mode_refused and a message saying only simulated is available", () => {
    for (const mode of ["sandbox", "live"]) {
      const error = refusal(() => assertSimulated(mode));
      expect(error.code).toBe("environment_mode_refused");
      expect(error.message).toContain("only simulated");
    }
  });

  it("FR-017 accepts simulated, which is independent of the timing mode", () => {
    for (const timing of ["live", "fast", "step"]) {
      expect(() => assertSimulated("simulated", timing)).not.toThrow();
    }
  });

  it("FR-017 refuses an unknown environment mode the same way", () => {
    expect(refusal(() => assertSimulated("staging")).code).toBe("environment_mode_refused");
  });

  it("FR-029 accepts loopback addresses only", () => {
    expect(() => assertLoopbackUrl("mockControlUrl", "http://127.0.0.1:3000")).not.toThrow();
    expect(() => assertLoopbackUrl("mockControlUrl", "http://[::1]:3000/path")).not.toThrow();
    for (const url of ["http://localhost:3000", "http://10.1.2.3:3000", "https://127.0.0.1:3000", "http://127.0.0.1.example.com:3000"]) {
      expect(refusal(() => assertLoopbackUrl("mockControlUrl", url)).code).toBe("settings_refused");
    }
  });

  it("FR-029 a settings file naming a non-loopback address makes the loader refuse, naming the setting", () => {
    const folder = mkdtempSync(join(tmpdir(), "f043-settings-"));
    const file = join(folder, "settings.json");
    const settings = JSON.parse(JSON.stringify(loadSimulationSettings())) as Record<string, unknown>;
    writeFileSync(file, JSON.stringify({ ...settings, identityServiceMockUrl: "http://203.0.113.9:3010" }));
    const error = refusal(() => loadSimulationSettings(file));
    expect(error.code).toBe("settings_refused");
    expect(error.message).toContain("identityServiceMockUrl");
    expect(error.message).not.toContain("203.0.113.9");
  });

  it("FR-017 the committed settings load", () => {
    expect(loadSimulationSettings().outputFolder).toBe(".sim-output");
  });
});
