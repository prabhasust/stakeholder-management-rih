// Integration tests: exit codes of the scenario command. FR-017, FR-018, SIM-ENV-06, T-INT-CLI-EXIT.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { runCli } from "../../mocks/scenario-engine/cli";
import { TODAY, instantClock, startSimulation, type Simulation } from "../helpers/simulation-harness";

let simulation: Simulation;
beforeEach(async () => { simulation = await startSimulation(); });
afterEach(async () => { await simulation.close(); });

async function cli(argv: string[]): Promise<{ exit: number; output: string }> {
  const lines: string[] = [];
  const exit = await runCli(argv, { write: (line) => lines.push(line) }, { environment: simulation.env, clock: instantClock(), today: TODAY });
  return { exit, output: lines.join("\n") };
}

describe("F-043 scenario command", () => {
  it("FR-018 scenario:samples exits 0 when every sample passes", async () => {
    const { exit, output } = await cli(["--samples", "--profile", "test-only-target"]);
    expect(output).toMatch(/result=pass/);
    expect(exit).toBe(0);
  });

  it("FR-018 scenario:samples exits 1 when any sample fails", async () => {
    simulation.env.testOnlyTarget.behave("identity.change", { outcome: "refuse", reason: "account-not-found" });
    const { exit, output } = await cli(["--samples", "--profile", "test-only-target"]);
    expect(output).toMatch(/result=fail/);
    expect(exit).toBe(1);
  });

  it("FR-018 scenario:samples exits 1 when any sample is incomplete", async () => {
    simulation.env.testOnlyTarget.behave("identity.change", { outcome: "error" });
    const { exit, output } = await cli(["--samples", "--profile", "test-only-target"]);
    expect(output).toMatch(/result=incomplete/);
    expect(exit).toBe(1);
  });

  it("FR-018 a single scenario exits 0 only on pass", async () => {
    expect((await cli(["--scenario", "samples/tick", "--timing", "fast", "--profile", "test-only-target"])).exit).toBe(0);
    expect((await cli(["--scenario", "samples/tick", "--timing", "fast", "--profile", "local"])).exit).toBe(1);
  });

  it("FR-017 --environment sandbox exits non-zero printing environment_mode_refused, and plays nothing", async () => {
    const { exit, output } = await cli(["--scenario", "samples/tick", "--environment", "sandbox"]);
    expect(exit).not.toBe(0);
    expect(output).toContain("environment_mode_refused");
    expect(simulation.env.testOnlyTarget.received).toHaveLength(0);
  });

  it("FR-003 a refused scenario exits non-zero, names the rule and plays nothing", async () => {
    const { exit, output } = await cli(["--scenario", "invalid-scenarios/unknown-item", "--scenario-root", "tests/fixtures/f043"]);
    expect(exit).toBe(1);
    expect(output).toContain("unknown-item");
    expect(simulation.env.testOnlyTarget.received).toHaveLength(0);
  });

  it("FR-018 an unknown option exits 2", async () => {
    expect((await cli(["--no-such-option"])).exit).toBe(2);
  });
});
