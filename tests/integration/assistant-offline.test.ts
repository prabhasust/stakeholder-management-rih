// F-019 T-OFF-01 (NFR-004, NFR-INT-09): every F-019 suite runs with outbound network blocked. It starts a second
// Vitest run with `vitest.assistant-offline.config.ts`, whose setup file refuses any connection to a host other than
// this computer. First the fixture run proves the blocker fails a run and names the host; then the F-019 suites must
// pass. These suites used to run inside `records-offline`; they moved here so that wrapper stays under its 600 s limit.
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

function offlineRun(withFixture: boolean): { status: number | null; output: string } {
  const run = spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run", "--config", "vitest.assistant-offline.config.ts", "--maxWorkers=2"], {
    // Why maxBuffer: the child prints one connector log line per call, so its output passes spawnSync's 1 MiB
    // default and Node stops the child (status 143) even though every test passed. This is the capture buffer, not a check.
    encoding: "utf8", timeout: 600_000, maxBuffer: 256 * 1024 * 1024,
    env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0", ASSISTANT_OFFLINE_FIXTURE: withFixture ? "1" : "0" },
  });
  return { status: run.status, output: `${run.stdout}\n${run.stderr}` };
}

describe("T-OFF-01 the F-019 suites with outbound network blocked", () => {
  it("refusal: a run with one outbound call fails, naming the blocked host", () => {
    const run = offlineRun(true);
    expect(run.status).not.toBe(0);
    expect(run.output).toMatch(/Outbound network is blocked in the offline run: 192\.0\.2\.1/);
  }, 120_000);

  it("grant: the F-019 suites pass, and none tried to leave this computer", () => {
    const run = offlineRun(false);
    expect(run.output).not.toMatch(/Outbound network is blocked/);
    // A failure shows the end of the child's output, which names the failing test.
    expect(run.status, run.output.slice(-3000)).toBe(0);
    expect(run.output).toMatch(/Test Files\s+\d+ passed/);
  }, 620_000);
});
