// F-023's risk suites pass with outbound network blocked except loopback (T081, TS-35; NFR-003, NFR-INT-10,
// NFR-INT-11). It starts a second Vitest run with `vitest.risk-offline.config.ts` and checks that the run passed.
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

describe("TS-35 the risk suites with outbound network blocked", () => {
  it("pass", () => {
    const run = spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run", "--config", "vitest.risk-offline.config.ts", "--maxWorkers=2"], {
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
