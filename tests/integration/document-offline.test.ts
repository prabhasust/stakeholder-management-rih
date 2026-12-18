// F-024 T096 (TS-33; NFR-003, NFR-INT-10, NFR-INT-11, SC-011): the document suites pass with every connection to a host
// other than this computer refused. It starts further Vitest runs with `vitest.f024-offline.config.ts` and checks each.
// - The planted run (DOCUMENT_OFFLINE_FIXTURE=1) runs only a fixture that makes one outbound call, and must fail: this is
//   what shows the blocker can fail a run.
// - Why several runs: all the suites in one run pass the 600 s a run may take. The fault suite alone takes about 520 s,
//   because its slow cases wait on a 10 second store, so it is split by test name as F-023 split its own. None is
//   skipped and no limit is raised.
// - Live mode: the runs include the live-mode refusals of the three connectors the documents touch: CON-08 (records,
//   `record-store-settings`), CON-05 (documents, `document-store-settings` and `document-store-f024.contract`) and
//   CON-12 (labels, `connector-modes-and-classes`).
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

const LIVE_REFUSALS = ["tests/unit/record-store-settings", "tests/unit/document-store-settings", "tests/integration/connector-modes-and-classes"];

const RUNS: ReadonlyArray<[string, readonly string[]]> = [
  ["the unit, contract and security suites, with the live-mode refusals", ["tests/unit/document-", "tests/contract/document-", "tests/security/document-", ...LIVE_REFUSALS]],
  ["the integration suites", ["tests/integration/document-"]],
  ["the first half of the system suites", ["tests/system/access-probe-documents", "tests/system/document-a", "tests/system/document-c", "tests/system/document-d", "tests/system/document-e", "tests/system/document-h", "tests/system/document-i", "tests/system/document-l"]],
  ["the second half of the system suites", ["tests/system/document-o", "tests/system/document-p", "tests/system/document-r", "tests/system/document-s", "tests/system/document-t", "tests/system/document-u"]],
  ["the quick fault cases", ["tests/system/document-faults", "-t", "^(?!.*slow:)"]],
  ["the slow read faults", ["tests/system/document-faults", "-t", "slow:.*unavailable after waiting"]],
  ["the slow write faults", ["tests/system/document-faults", "-t", "slow:.*outcome_unknown"]],
];

/**
 * Vitest's own start file, found where Node finds the package: a worktree of the repository has no node_modules of its
 * own and uses the one of the checkout above it.
 */
const VITEST_START = join(dirname(createRequire(join(process.cwd(), "package.json")).resolve("vitest/package.json")), "vitest.mjs");

function offlineRun(filters: readonly string[], variables: Record<string, string> = {}) {
  const run = spawnSync(process.execPath, [VITEST_START, "run", "--config", "vitest.f024-offline.config.ts", "--maxWorkers=2", ...filters], {
    // Why maxBuffer: the child prints one connector log line per call, which passes spawnSync's 1 MiB default.
    encoding: "utf8", timeout: 600_000, maxBuffer: 256 * 1024 * 1024, env: { ...process.env, ...variables, NO_COLOR: "1", FORCE_COLOR: "0" },
  });
  const output = `${run.stdout}\n${run.stderr}`;
  const failureLines = output.split("\n").filter((line) => /FAIL|Error|Test Files|Tests\s/.test(line));
  return { status: run.status, output, detail: `status=${run.status} signal=${run.signal} error=${run.error}\n${failureLines.join("\n")}`.slice(0, 4000) };
}

describe("TS-33 the document suites with outbound network blocked", () => {
  it("nfr_003 a run fails when a test connects to another host (the planted call)", () => {
    const run = offlineRun([], { DOCUMENT_OFFLINE_FIXTURE: "1" });
    expect(run.status, run.detail).not.toBe(0);
    expect(run.output).toContain("Outbound network is blocked");
  }, 620_000);

  it("nfr_003 every document suite is in one of the runs, and none is F-007's own offline test or this file", () => {
    const suites = ["system", "unit", "contract", "integration", "security"].flatMap((folder) =>
      readdirSync(`tests/${folder}`)
        .filter((name) => /^(document-|access-probe-documents).*\.test\.ts$/.test(name))
        .filter((name) => name !== "document-store-offline.test.ts" && name !== "document-offline.test.ts")
        .map((name) => `tests/${folder}/${name}`));
    expect(suites.length).toBeGreaterThan(50);
    expect(suites.filter((suite) => !RUNS.some(([, filters]) => filters.some((filter) => suite.startsWith(filter))))).toEqual([]);
  });

  it.each(RUNS)("nfr_int_10 %s pass", (_what, filters) => {
    const run = offlineRun(filters);
    expect(run.status, run.detail).toBe(0);
    expect(run.output).toMatch(/Test Files\s+\d+ passed/);
  }, 620_000);
});
