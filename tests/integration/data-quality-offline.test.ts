// F-031's suites pass with outbound network blocked except loopback (T116, TS-46; NFR-004, NFR-INT-09, SIM-ENV-05).
// It starts further Vitest runs with `vitest.data-quality-offline.config.ts` and checks that each passed, and that the blocker really refuses an outside
// address, so a planted call to another host would fail the run. The suites are split into runs so that none passes the 600 s limit a run has;
// none is skipped and the limit is not raised. The job start-time check is BLOCKED with the job (DEC-F031-01), so there is no job run here.
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { createServer, connect } from "node:net";
import { describe, expect, it } from "vitest";
import { blockOutboundNetwork } from "../support/block-outbound-network";

const SYSTEM = "tests/system/";
const RUNS: ReadonlyArray<[string, readonly string[]]> = [
  ["the unit, contract, integration and security suites", [
    "tests/unit/data-quality-", "tests/unit/digest-", "tests/unit/access-model-data-quality", "tests/unit/navigation-data-quality", "tests/unit/server-data-quality",
    "tests/unit/settings-catalogue-data-quality", "tests/contract/data-quality-", "tests/integration/data-quality-answer", "tests/integration/data-quality-earlier",
    "tests/integration/data-quality-pack", "tests/security/data-quality-a", "tests/security/data-quality-d", "tests/security/data-quality-n", "tests/security/data-quality-page",
    "tests/security/data-quality-recertify", "tests/security/data-quality-stale", "tests/security/digest-",
  ]],
  ["the ring-fencing probe", ["tests/security/data-quality-ring"]],
  ["the first group of system suites", [`${SYSTEM}data-quality-assign`, `${SYSTEM}data-quality-budgets`, `${SYSTEM}data-quality-directory`, `${SYSTEM}data-quality-door`, `${SYSTEM}data-quality-faults`, `${SYSTEM}data-quality-internal`]],
  ["the second group of system suites", [`${SYSTEM}data-quality-leaver`, `${SYSTEM}data-quality-measures`, `${SYSTEM}data-quality-no-steward`, `${SYSTEM}data-quality-read-faults`, `${SYSTEM}data-quality-served`]],
  ["the third group of system suites", [`${SYSTEM}data-quality-lens`, `${SYSTEM}data-quality-recertify`, `${SYSTEM}data-quality-record`, `${SYSTEM}data-quality-review`, `${SYSTEM}data-quality-settings`, `${SYSTEM}data-quality-stale`]],
  ["the digest and confirm-date system suites", [`${SYSTEM}digest-`, `${SYSTEM}interaction-confirmed-on`, `${SYSTEM}activity-no-digest`]],
];

describe("TS-46 the blocker", () => {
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

describe("TS-46 the F-031 suites with outbound network blocked", () => {
  it("every F-031 suite is in one of the runs", () => {
    const wanted = /^(data-quality-|digest-|interaction-confirmed-on|activity-no-digest|access-model-data-quality|navigation-data-quality|server-data-quality|settings-catalogue-data-quality).*\.test\.ts$/;
    const suites = ["system", "unit", "contract", "integration", "security"].flatMap((folder) =>
      readdirSync(`tests/${folder}`).filter((name) => wanted.test(name) && name !== "data-quality-offline.test.ts").map((name) => `tests/${folder}/${name}`));
    expect(suites.length).toBeGreaterThan(40);
    expect(suites.filter((suite) => !RUNS.some(([, filters]) => filters.some((filter) => suite.startsWith(filter))))).toEqual([]);
  });

  it.each(RUNS)("%s pass", (_what, filters) => {
    const run = spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run", "--config", "vitest.data-quality-offline.config.ts", "--maxWorkers=2", ...filters], {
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
