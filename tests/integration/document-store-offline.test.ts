// T077: the F-007 suites pass with outbound network blocked (T-OFF-01; NFR-003).
// It starts a second Vitest run with `vitest.documents-offline.config.ts`, whose setup file refuses any connection to a
// host other than this computer, and checks that the run passed. The blocker itself is proved by F-005's
// `records-offline.test.ts`, which this test reuses rather than repeats.
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

describe("T-OFF-01 the F-007 suites with outbound network blocked", () => {
  it("pass", () => {
    const run = spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run", "--config", "vitest.documents-offline.config.ts", "--maxWorkers=2"], {
      encoding: "utf8", timeout: 400_000, env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0" },
    });
    // A failure shows the end of the child's output, which names the failing test.
    expect(run.status, `${run.stdout}\n${run.stderr}`.slice(-3000)).toBe(0);
    expect(run.stdout + run.stderr).toMatch(/Test Files\s+\d+ passed/);
  }, 420_000);
});
