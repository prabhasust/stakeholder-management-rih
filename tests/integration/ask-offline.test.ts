// T-OFF-01 for F-028 (T027, T028; NFR-004, NFR-INT-09): the Ask pane's own tests (pane components, the ask and suggested
// questions routes, the recorded replies) run with outbound network blocked. It starts a second Vitest run with
// `vitest.assistant-offline.config.ts` narrowed to F-028's files by ASK_OFFLINE=1; that config's setup file refuses any
// connection to a host other than this computer. First the fixture run proves the blocker fails a run and names the
// host; then F-028's tests must pass. The Playwright suite is limited to loopback by its own start-up (the system is
// started on 127.0.0.1), which tests/e2e/ask-pane-faults.spec.ts checks from the browser side.
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

function offlineRun(withFixture: boolean): { status: number | null; output: string } {
  const run = spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run", "--config", "vitest.assistant-offline.config.ts", "--maxWorkers=2"], {
    // Why maxBuffer: the child prints one log line per call, so its output passes spawnSync's 1 MiB default and Node
    // stops the child even though every test passed. This is the capture buffer, not a check.
    encoding: "utf8", timeout: 600_000, maxBuffer: 256 * 1024 * 1024,
    env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0", ASK_OFFLINE: "1", ASSISTANT_OFFLINE_FIXTURE: withFixture ? "1" : "0" },
  });
  return { status: run.status, output: `${run.stdout}\n${run.stderr}` };
}

describe("T-OFF-01 the F-028 suites with outbound network blocked", () => {
  it("refusal: a run with one outbound call fails, naming the blocked host", () => {
    const run = offlineRun(true);
    expect(run.status).not.toBe(0);
    expect(run.output).toMatch(/Outbound network is blocked in the offline run: 192\.0\.2\.1/);
  }, 120_000);

  it("grant: the F-028 tests pass, and none tried to leave this computer", () => {
    const run = offlineRun(false);
    expect(run.output).not.toMatch(/Outbound network is blocked/);
    expect(run.status, run.output.slice(-3000)).toBe(0);
    expect(run.output).toMatch(/Test Files\s+\d+ passed/);
    // The narrowing took effect: F-028's pane tests ran, and F-019's suites did not run again here.
    expect(run.output).toMatch(/ask-pane-reply/);
    expect(run.output).not.toMatch(/assistant-mock\.test/);
  }, 620_000);
});
