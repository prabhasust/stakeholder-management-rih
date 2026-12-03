// T069 (T-PLT-01; FR-037, FR-009, NFR-INT-11, SC-019): the platform match check, run against the mocks in simulated
// mode. With each deliberate difference in turn, (a) an owning team the records mock's description does not hold and
// (b) a role in `access.columnProfileRoles` the mock's column profile does not list, the check names the difference,
// labels its output early warning, prints "sandbox: not run" and exits non-zero. With no difference it exits 0 and
// still prints "sandbox: not run": a simulated match is never shown as the sandbox pass. Sandbox mode reads nothing
// and calls no tenant. Synthetic data only.
import { beforeAll, describe, expect, it } from "vitest";
import { loadSimulatedSources, runPlatformMatch, type PlatformSources } from "../../scripts/access/check-platform-match";

const SANDBOX_NOT_RUN = "sandbox: not run";
const EARLY_WARNING = /early warning/i;

let sources: PlatformSources;
beforeAll(async () => { sources = await loadSimulatedSources(); });

/** Runs the check with these sources and returns its exit code and everything it printed. */
async function run(args: string[], given: PlatformSources, isRunByPerson = false): Promise<{ exitCode: number; output: string }> {
  const printed: string[] = [];
  const exitCode = await runPlatformMatch(args, { loadSources: async () => given, write: (text) => printed.push(text), isRunByPerson: () => isRunByPerson });
  return { exitCode, output: printed.join("") };
}

describe("T-PLT-01 the platform match check against the mocks (FR-037)", () => {
  it("exits 0 with no difference, labels the output early warning and prints sandbox: not run", async () => {
    const { exitCode, output } = await run(["--mode", "simulated"], sources);
    expect(output).toMatch(EARLY_WARNING);
    expect(output).toContain("no difference");
    expect(output).toContain(SANDBOX_NOT_RUN);
    expect(exitCode).toBe(0);
  });

  it("(a) names an owning team that the records mock's description does not hold, and exits non-zero", async () => {
    const [missing, ...kept] = sources.mockDescription.owningTeams;
    const differing: PlatformSources = { ...sources, mockDescription: { ...sources.mockDescription, owningTeams: kept } };
    const { exitCode, output } = await run(["--mode", "simulated"], differing);
    expect(output).toContain(`owning team ${missing.scope}/${missing.level} (${missing.groupId})`);
    expect(output).toMatch(EARLY_WARNING);
    expect(output).toContain(SANDBOX_NOT_RUN);
    expect(exitCode).not.toBe(0);
  });

  it("(b) names a column-profile role of the hub settings that the mock's column profile does not list, and exits non-zero", async () => {
    const differing: PlatformSources = {
      ...sources, hubSettings: { ...sources.hubSettings, columnProfileRoles: [...sources.hubSettings.columnProfileRoles, "approver"] },
    };
    const { exitCode, output } = await run(["--mode", "simulated"], differing);
    expect(output).toContain("column profile role approver");
    expect(output).toMatch(EARLY_WARNING);
    expect(output).toContain(SANDBOX_NOT_RUN);
    expect(exitCode).not.toBe(0);
  });

  it("names a record whose owner is not the owning team of its (scope, level), and exits non-zero", async () => {
    const [first, ...rest] = sources.recordOwners.filter((record) => record.scope === "network");
    const otherTeam = sources.hubSettings.owningTeams.find((team) => team.scope === "retail-facing")!.groupId;
    const differing: PlatformSources = { ...sources, recordOwners: [{ ...first, ownerId: otherTeam }, ...rest] };
    const { exitCode, output } = await run(["--mode", "simulated"], differing);
    expect(output).toContain(first.recordId);
    expect(output).toContain(otherTeam);
    expect(exitCode).not.toBe(0);
  });

  it("lists the hub-wide and network-and-retail-facing records as not covered, never as a pass", async () => {
    const { output } = await run(["--mode", "simulated"], sources);
    expect(output).toMatch(/not covered: \d+ records? in hub-wide or network-and-retail-facing/);
  });
});

describe("T-PLT-01 sandbox mode is for a person and calls no tenant (SC-019)", () => {
  it("refuses to run unless a person runs it, reads nothing and prints sandbox: not run", async () => {
    let loaded = false;
    const printed: string[] = [];
    const exitCode = await runPlatformMatch(["--mode", "sandbox"], {
      loadSources: async () => { loaded = true; return sources; }, write: (text) => printed.push(text), isRunByPerson: () => false,
    });
    expect(loaded).toBe(false);
    expect(printed.join("")).toContain(SANDBOX_NOT_RUN);
    expect(printed.join("")).toMatch(/refused/i);
    expect(exitCode).not.toBe(0);
  });

  it("run by a person, still calls no tenant from this script and prints sandbox: not run, never a pass", async () => {
    const { exitCode, output } = await run(["--mode", "sandbox"], sources, true);
    expect(output).toContain(SANDBOX_NOT_RUN);
    expect(output).not.toContain("no difference");
    expect(exitCode).not.toBe(0);
  });

  it("refuses a missing or unknown mode with the usage text", async () => {
    expect((await run([], sources)).exitCode).toBe(64);
    expect((await run(["--mode", "live"], sources)).exitCode).toBe(64);
  });
});
