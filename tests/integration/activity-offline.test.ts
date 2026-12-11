// F-035's suites pass with outbound network blocked except loopback (T077, TS-30; NFR-003, FR-026, NFR-INT-09, NFR-INT-10).
// It starts further Vitest runs with `vitest.activity-offline.config.ts` and checks that each passed, and that the blocker
// really refuses an outside address, so a planted call to another host would fail the run.
// The suites are split into runs so that none passes the 600 s limit a run has; none is skipped and the limit is not raised.
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { createServer, connect } from "node:net";
import { describe, expect, it } from "vitest";
import { blockOutboundNetwork } from "../support/block-outbound-network";

const RUNS: ReadonlyArray<[string, readonly string[]]> = [
  ["the unit, contract, integration and security suites", ["tests/unit/activity-", "tests/contract/activity-", "tests/contract/record-store-f035", "tests/integration/activity-", "tests/security/activity-"]],
  ["the first half of the system suites", ["tests/system/access-probe-activity", "tests/system/activity-a", "tests/system/activity-b", "tests/system/activity-c", "tests/system/activity-d", "tests/system/activity-f"]],
  ["the second half of the system suites", ["tests/system/activity-m", "tests/system/activity-n", "tests/system/activity-p", "tests/system/activity-r", "tests/system/activity-s", "tests/system/activity-w"]],
];

describe("TS-30 the blocker", () => {
  it("refuses an outside address, so a planted outside call fails a run, and still allows loopback", async () => {
    const unblock = blockOutboundNetwork();
    try {
      expect(() => connect({ host: "93.184.216.34", port: 443 })).toThrow(/blocked/);
      const server = createServer((socket) => socket.end());
      await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
      const port = (server.address() as { port: number }).port;
      await new Promise<void>((resolve, reject) => {
        const client = connect({ host: "127.0.0.1", port }, () => { client.end(); resolve(); });
        client.on("error", reject);
      });
      await new Promise<void>((resolve) => server.close(() => resolve()));
    } finally {
      unblock();
    }
  });
});

describe("TS-30 the activity suites with outbound network blocked", () => {
  it("every activity suite is in one of the runs", () => {
    const suites = ["system", "unit", "contract", "integration", "security"].flatMap((folder) =>
      readdirSync(`tests/${folder}`)
        .filter((name) => /^(activity-|access-probe-activity|record-store-f035).*\.test\.ts$/.test(name) && name !== "activity-offline.test.ts")
        .map((name) => `tests/${folder}/${name}`));
    expect(suites.length).toBeGreaterThan(15);
    expect(suites.filter((suite) => !RUNS.some(([, filters]) => filters.some((filter) => suite.startsWith(filter))))).toEqual([]);
  });

  it.each(RUNS)("%s pass", (_what, filters) => {
    const run = spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run", "--config", "vitest.activity-offline.config.ts", "--maxWorkers=2", ...filters], {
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
