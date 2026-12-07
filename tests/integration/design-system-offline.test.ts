// F-050 T041 (T-OFF-01; NFR-003, NFR-INT-09): the F-050 suites pass with outbound network blocked except loopback.
// It starts a second Vitest run with `vitest.design-system-offline.config.ts` (F-005's blocker, proved by
// `records-offline.test.ts`, reused) and checks that the run passed.
//
// Why a wrapper of its own: the F-005 offline run is close to its 600 s limit on its own, and F-050's card-view suite
// pushed it over (status 143). The limit is not raised; the F-050 suites run here instead.
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

describe("T-OFF-01 the F-050 suites with outbound network blocked", () => {
  it("pass", () => {
    const run = spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run", "--config", "vitest.design-system-offline.config.ts", "--maxWorkers=2"], {
      // Why maxBuffer: each started system prints one log line per call, which passes spawnSync's 1 MiB default; the child
      // would then be stopped (status 143 or ENOBUFS).
      encoding: "utf8", timeout: 600_000, maxBuffer: 256 * 1024 * 1024, env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0" },
    });
    const output = `${run.stdout}\n${run.stderr}`;
    const failureLines = output.split("\n").filter((line) => /FAIL|Error|Test Files|Tests\s/.test(line));
    const detail = `status=${run.status} signal=${run.signal} error=${run.error}\n${failureLines.join("\n")}`.slice(0, 4000);
    expect(run.status, detail).toBe(0);
    expect(output).toMatch(/Test Files\s+\d+ passed/);
  }, 620_000);
});
