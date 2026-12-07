// F-023's risk suites pass with outbound network blocked except loopback (T081, TS-35; NFR-003, NFR-INT-10,
// NFR-INT-11). It starts further Vitest runs with `vitest.risk-offline.config.ts` and checks that each passed.
//
// Why several runs: all the suites in one run pass the 600 s limit a run has. As F-014 did, they are split, none skipped
// and the limit not raised. The fault suite alone takes over 600 s, because its slow cases wait on a 10 second store, so
// it is split by test name into the quick cases, the slow reads and the slow writes. Each entry is a run's arguments:
// file name filters, and for the fault suite a test name pattern.
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

const RUNS: ReadonlyArray<[string, readonly string[]]> = [
  ["the first half of the system suites", ["tests/system/access-probe-risks", "tests/system/risk-a", "tests/system/risk-c", "tests/system/risk-d", "tests/system/risk-e", "tests/system/risk-h"]],
  ["the quick fault cases", ["tests/system/risk-faults", "-t", "^(?!.*slow:)"]],
  ["the slow read faults", ["tests/system/risk-faults", "-t", "slow:.*unavailable after waiting"]],
  ["the slow write faults", ["tests/system/risk-faults", "-t", "slow:.*outcome_unknown"]],
  ["the second half of the system suites", ["tests/system/risk-l", "tests/system/risk-o", "tests/system/risk-r", "tests/system/risk-s"]],
  ["the unit, contract, integration and security suites", ["tests/unit/risk-", "tests/contract/risk-", "tests/integration/risk-", "tests/security/risk-"]],
];

describe("TS-35 the risk suites with outbound network blocked", () => {
  it("every risk suite is in one of the runs", () => {
    const suites = ["system", "unit", "contract", "integration", "security"].flatMap((folder) =>
      readdirSync(`tests/${folder}`)
        .filter((name) => /^(risk-|access-probe-risks).*\.test\.ts$/.test(name) && name !== "risk-offline.test.ts")
        .map((name) => `tests/${folder}/${name}`));
    expect(suites.filter((suite) => !RUNS.some(([, filters]) => filters.some((filter) => suite.startsWith(filter))))).toEqual([]);
  });

  it.each(RUNS)("%s pass", (_what, filters) => {
    const run = spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run", "--config", "vitest.risk-offline.config.ts", "--maxWorkers=2", ...filters], {
      // Why maxBuffer: the child prints one connector log line per call, which passes spawnSync's 1 MiB default.
      encoding: "utf8", timeout: 600_000, maxBuffer: 256 * 1024 * 1024, env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0" },
    });
    const output = `${run.stdout}\n${run.stderr}`;
    const failureLines = output.split("\n").filter((line) => /FAIL|Error|Test Files|Tests\s/.test(line));
    const detail = `status=${run.status} signal=${run.signal} error=${run.error}\n${failureLines.join("\n")}`.slice(0, 4000);
    expect(run.status, detail).toBe(0);
    expect(output).toMatch(/Test Files\s+\d+ passed/);
  }, 620_000);
});
