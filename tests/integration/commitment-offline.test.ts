// F-021's commitment suites pass with outbound network blocked except loopback (T084, TS-37; NFR-003, NFR-INT-09, NFR-INT-10). It
// starts further Vitest runs with `vitest.commitment-offline.config.ts` and checks that each passed.
//
// Why several runs: all the suites in one run pass the 600 s limit a run has. As F-023 did, they are split, none skipped and the limit
// not raised. The fault suite alone takes over 600 s, because its slow cases wait on a 10 second store, so it is split by test name
// into the quick cases, the slow reads and the slow writes. Each entry is a run's arguments: file name filters, and for the fault
// suite a test name pattern.
// The start time of `npm run start:local` is not read here: this test starts the same system (`startSystem()`) in each run, and the
// notes record the time of the start command by itself.
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

const RUNS: ReadonlyArray<[string, readonly string[]]> = [
  ["the first half of the system suites", ["tests/system/access-probe-commitments", "tests/system/commitment-b", "tests/system/commitment-c", "tests/system/commitment-d", "tests/system/commitment-from", "tests/system/commitment-h", "tests/system/commitment-i", "tests/system/commitment-l"]],
  ["the quick fault cases", ["tests/system/commitment-faults", "-t", "^(?!.*slow:)"]],
  ["the slow read faults", ["tests/system/commitment-faults", "-t", "slow:.*unavailable after waiting"]],
  ["the slow write faults", ["tests/system/commitment-faults", "-t", "slow:.*outcome_unknown"]],
  ["the second half of the system suites", ["tests/system/commitment-o", "tests/system/commitment-p", "tests/system/commitment-reg", "tests/system/commitment-rem", "tests/system/commitment-ro", "tests/system/commitment-s", "tests/system/commitment-t"]],
  ["the unit, contract, integration and security suites", ["tests/unit/commitment-", "tests/unit/access-model-commitments", "tests/unit/server-commitment-routes", "tests/unit/navigation-commitments", "tests/contract/commitment-", "tests/integration/commitment-", "tests/security/commitment-"]],
];

describe("TS-37 the commitment suites with outbound network blocked", () => {
  it("every commitment suite is in one of the runs", () => {
    const suites = ["system", "unit", "contract", "integration", "security"].flatMap((folder) =>
      readdirSync(`tests/${folder}`)
        .filter((name) => /^(commitment-|access-probe-commitments|access-model-commitments|server-commitment-routes|navigation-commitments).*\.test\.tsx?$/.test(name) && name !== "commitment-offline.test.ts")
        .map((name) => `tests/${folder}/${name}`));
    expect(suites.length).toBeGreaterThan(30);
    expect(suites.filter((suite) => !RUNS.some(([, filters]) => filters.some((filter) => suite.startsWith(filter))))).toEqual([]);
  });

  it.each(RUNS)("%s pass", (_what, filters) => {
    const run = spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run", "--config", "vitest.commitment-offline.config.ts", "--maxWorkers=2", ...filters], {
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
