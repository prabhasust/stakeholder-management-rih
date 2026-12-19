// The F-042 suites pass with outbound network blocked (T-OFF-01; NFR-INT-09, NFR-INT-10, SIM-MCK-14). It starts a second Vitest run
// with `vitest.wider-offline.config.ts`, which refuses any connection to a host other than this computer (F-005's blocker, reused).
// The planted mutation is a fixture that makes one call to a non-loopback address; the blocker must fail the run.
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

function offlineRun(variables: Record<string, string> = {}) {
  const run = spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run", "--config", "vitest.wider-offline.config.ts", "--maxWorkers=2"], {
    // The child prints one connector log line for each call, which passes spawnSync's 1 MiB default.
    encoding: "utf8", timeout: 900_000, maxBuffer: 256 * 1024 * 1024,
    env: { ...process.env, ...variables, NO_COLOR: "1", FORCE_COLOR: "0" },
  });
  const output = `${run.stdout}\n${run.stderr}`;
  const failureLines = output.split("\n").filter((line) => /FAIL|Error|Test Files|Tests\s/.test(line));
  return { status: run.status, output, detail: `status=${run.status} signal=${run.signal}\n${failureLines.join("\n")}`.slice(0, 4000) };
}

describe("T-OFF-01 the F-042 suites with outbound network blocked", () => {
  it("fail when a test connects to another host (the planted mutation)", () => {
    const run = offlineRun({ WIDER_OFFLINE_FIXTURE: "1" });

    expect(run.status, run.detail).not.toBe(0);
    expect(run.output).toContain("Outbound network is blocked");
  }, 620_000);

  it("pass", () => {
    const run = offlineRun();

    expect(run.status, run.detail).toBe(0);
    expect(run.output).toMatch(/Test Files\s+\d+ passed/);
  }, 920_000);
});
