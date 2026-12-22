// F-032's suites pass with outbound network blocked except loopback (T109, T-OFF-01; NFR-003, NFR-INT-09).
// It starts further Vitest runs with `vitest.notifications-offline.config.ts` and checks that each passed, and that the blocker really
// refuses an outside address, so a planted call to another host would fail the run. The suites are split into runs so that none passes
// the 600 s limit a run has; none is skipped and the limit is not raised.
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { connect, createServer } from "node:net";
import { describe, expect, it } from "vitest";
import { blockOutboundNetwork } from "../support/block-outbound-network";

const OWN = /^(notifications-|notification-|teams-|access-probe-notifications).*\.test\.ts$/;

const RUNS: ReadonlyArray<[string, readonly string[]]> = [
  ["the unit, contract, integration and security suites", ["tests/unit/notifications-", "tests/contract/notifications-", "tests/contract/teams-", "tests/integration/notification", "tests/integration/teams-", "tests/security/notifications-", "tests/security/teams-"]],
  ["the first half of the system suites", ["tests/system/notifications-a", "tests/system/notifications-c", "tests/system/notifications-e", "tests/system/notifications-l", "tests/system/teams-"]],
  ["the second half of the system suites", ["tests/system/notifications-d", "tests/system/notifications-o", "tests/system/notifications-p", "tests/system/notifications-r", "tests/system/notifications-s"]],
  ["the access probe run", ["tests/system/access-probe-notifications"]],
];

describe("T-OFF-01 the blocker", () => {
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

describe("T-OFF-01 the notification suites with outbound network blocked", () => {
  it("every notification suite is in one of the runs", () => {
    const suites = ["system", "unit", "contract", "integration", "security"].flatMap((folder) =>
      readdirSync(`tests/${folder}`).filter((name) => OWN.test(name) && name !== "notifications-offline.test.ts").map((name) => `tests/${folder}/${name}`));
    expect(suites.length).toBeGreaterThan(25);
    expect(suites.filter((suite) => !RUNS.some(([, filters]) => filters.some((filter) => suite.startsWith(filter))))).toEqual([]);
  });

  it.each(RUNS)("%s pass", (_what, filters) => {
    const run = spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run", "--config", "vitest.notifications-offline.config.ts", "--maxWorkers=2", ...filters], {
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
