// F-017 T034 (T-OFF-01; NFR-003, NFR-RF-01): the F-017 suites pass with outbound network blocked except loopback.
// It starts a second Vitest run with `vitest.outlook-offline.config.ts`, whose setup file refuses any connection to a
// host other than this computer (F-005's blocker, proved by `records-offline.test.ts` and reused here), and checks
// that the run passed. Every F-017 suite is in that run, so the case that waits for T016 (pack 2.6.0) fails it too
// until a person decides T016.
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

describe("T-OFF-01 the F-017 suites with outbound network blocked", () => {
  it("pass", () => {
    const run = spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run", "--config", "vitest.outlook-offline.config.ts", "--maxWorkers=2"], {
      encoding: "utf8", timeout: 600_000, env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0" },
    });
    // A failure shows the end of the child's output, which names the failing test.
    expect(run.status, `${run.stdout}\n${run.stderr}`.slice(-3000)).toBe(0);
    expect(run.stdout + run.stderr).toMatch(/Test Files\s+\d+ passed/);
  }, 620_000);
});
