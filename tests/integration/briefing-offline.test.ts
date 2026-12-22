// T012 (T-OFF-01; NFR-004, NFR-INT-09): the generate suites pass with outbound network blocked except loopback, so a pack is made with
// no call outside this computer. It starts a further Vitest run with `vitest.briefing-offline.config.ts` and checks that it passed.
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

describe("T-OFF-01 the briefing generate suites with outbound network blocked", () => {
  it("pass in a run where any connection to another host is refused", () => {
    const run = spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run", "--config", "vitest.briefing-offline.config.ts", "--maxWorkers=2"], {
      // Why maxBuffer: the child prints one connector log line per call, which passes spawnSync's 1 MiB default.
      encoding: "utf8", timeout: 600_000, maxBuffer: 256 * 1024 * 1024, env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0" },
    });
    const output = `${run.stdout}\n${run.stderr}`;
    const failureLines = output.split("\n").filter((line) => /FAIL|Error|Test Files|Tests\s/.test(line));
    expect(run.status, `status=${run.status} signal=${run.signal}\n${failureLines.join("\n")}`.slice(0, 4000)).toBe(0);
    expect(output).toMatch(/Test Files\s+\d+ passed/);
  }, 620_000);
});
