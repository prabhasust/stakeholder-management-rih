// F-025's suites pass with outbound network blocked except loopback (T091, TS-37; NFR-003, NFR-INT-09, NFR-INT-10). It starts further
// Vitest runs with `vitest.relationship-offline.config.ts` and checks that each passed, as risk-offline.test.ts does for F-023.
// The suites are split into runs so none passes the 600 s a run has; none is skipped and the limit is not raised. The store-call
// budgets are their own run so a budget failure is not mistaken for an outside call. A planted outside call must fail the offline run.
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

const RUNS: ReadonlyArray<[string, readonly string[]]> = [
  ["the door, probe, limit and log suites", ["tests/system/access-probe-relationships", "tests/system/relationship-door-inventory", "tests/system/relationship-request-limits", "tests/system/relationship-home-log", "tests/system/relationship-no-profile", "tests/system/relationship-access-log"]],
  ["the fault suite", ["tests/system/relationship-faults"]],
  ["the record, refusal, retry, validation and settings suites", ["tests/system/relationship-record", "tests/system/relationship-refusals", "tests/system/relationship-retry", "tests/system/relationship-validation", "tests/system/relationship-settings"]],
  ["the read suites", ["tests/system/relationship-page-reads", "tests/system/relationship-stakeholder-list", "tests/system/relationship-priority", "tests/system/relationship-map", "tests/system/relationship-heat-map", "tests/system/relationship-needs-attention"]],
  ["the store-call budgets", ["tests/system/relationship-budgets"]],
  ["the unit, contract, integration and security suites", ["tests/unit/relationship-", "tests/contract/relationship-", "tests/integration/relationship-", "tests/security/relationship-"]],
];

const vitest = (filters: readonly string[], env: Record<string, string> = {}) => spawnSync(process.execPath,
  ["node_modules/vitest/vitest.mjs", "run", "--config", "vitest.relationship-offline.config.ts", "--maxWorkers=2", ...filters], {
    // Why maxBuffer: the child prints one connector log line per call, which passes spawnSync's 1 MiB default.
    encoding: "utf8", timeout: 600_000, maxBuffer: 256 * 1024 * 1024, env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0", ...env },
  });

describe("TS-37 the relationship suites with outbound network blocked", () => {
  it("every relationship suite is in one of the runs", () => {
    const suites = ["system", "unit", "contract", "integration", "security"].flatMap((folder) =>
      readdirSync(`tests/${folder}`)
        .filter((name) => /^(relationship-|access-probe-relationships).*\.test\.ts$/.test(name) && !/relationship-(offline|planted-outside-call)/.test(name))
        .map((name) => `tests/${folder}/${name}`));
    expect(suites.length).toBeGreaterThan(20);
    expect(suites.filter((suite) => !RUNS.some(([, filters]) => filters.some((filter) => suite.startsWith(filter))))).toEqual([]);
  });

  it("a planted call to a host outside this computer fails the offline run, so the run can fail", () => {
    const run = vitest(["tests/system/relationship-planted-outside-call"], { RELATIONSHIP_PLANT: "1" });
    expect(run.status, "the planted outside call must fail").not.toBe(0);
  }, 120_000);

  it.each(RUNS)("%s pass", (_what, filters) => {
    const run = vitest(filters);
    const output = `${run.stdout}\n${run.stderr}`;
    const failureLines = output.split("\n").filter((line) => /FAIL|Error|Test Files|Tests\s/.test(line));
    const detail = `status=${run.status} signal=${run.signal} error=${run.error}\n${failureLines.join("\n")}`.slice(0, 4000);
    expect(run.status, detail).toBe(0);
    expect(output).toMatch(/Test Files\s+\d+ passed/);
  }, 620_000);
});
