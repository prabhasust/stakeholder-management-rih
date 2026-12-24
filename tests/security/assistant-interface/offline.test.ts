// T033 (F-029; NFR-001, NFR-INT-09, SIM-ENV-05, FR-014; T-OFFLINE-01): the whole F-029 suite passes with every outbound connection
// blocked except to this machine. It starts a second Vitest run with `vitest.assistant-interface-offline.config.ts`, which loads
// the blocker the other features' offline runs use (`tests/support/offline-setup.ts`, F-005's, reused).
//
// What this does not show: real timing. T-SPEED-01 (20 questions, at least 90% within 30 s) is not run and is deferred under
// WVR-PERF-01; no timing claim is made. The in-feature controls are the planted delays of T-NAME-05 and T-FLT-01 `slow`, and the
// 50-page bound of T-NAME-04.
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

function offlineRun(variables: Record<string, string> = {}) {
  const run = spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run", "--config", "vitest.assistant-interface-offline.config.ts", "--maxWorkers=2"], {
    // The child prints more than spawnSync's 1 MiB default.
    encoding: "utf8", timeout: 1_500_000, maxBuffer: 256 * 1024 * 1024,
    env: { ...process.env, ...variables, NO_COLOR: "1", FORCE_COLOR: "0" },
  });
  const output = `${run.stdout}\n${run.stderr}`;
  const failureLines = output.split("\n").filter((line) => /FAIL|Error|Test Files|Tests\s/.test(line));
  return { status: run.status, output, detail: `status=${run.status} signal=${run.signal}\n${failureLines.join("\n")}`.slice(0, 4000) };
}

describe("T-OFFLINE-01 the F-029 suites with outbound network blocked", () => {
  it("fail when a test connects to another host (the planted mutation)", () => {
    const run = offlineRun({ ASSISTANT_INTERFACE_OFFLINE_FIXTURE: "1" });

    expect(run.status, run.detail).not.toBe(0);
    expect(run.output).toContain("Outbound network is blocked");
  }, 120_000);

  it("pass", () => {
    const run = offlineRun();

    expect(run.status, run.detail).toBe(0);
    expect(run.output).toMatch(/Test Files\s+\d+ passed/);
  }, 1_600_000);
});
