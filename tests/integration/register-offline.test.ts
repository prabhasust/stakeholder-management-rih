// F-014's register and internal-people suites pass with outbound network blocked except loopback (T-OFF-01; TS-41;
// NFR-INT-09, NFR-INT-10). It starts a second Vitest run with `vitest.register-offline.config.ts` and checks that the run passed.
//
// Why a wrapper of its own: these suites used to run inside `records-offline.test.ts`. That run took 577 s of its 600 s
// once F-050's pack grew, and then timed out (status 143). The limit is not raised; the suites are split, none skipped.
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

describe("T-OFF-01 the register and internal-people suites with outbound network blocked", () => {
  it("pass", () => {
    const run = spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run", "--config", "vitest.register-offline.config.ts", "--maxWorkers=2"], {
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
