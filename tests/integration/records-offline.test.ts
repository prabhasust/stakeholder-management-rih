// The whole F-005 suite passes with outbound network blocked (T-OFF-01; NFR-004, NFR-INT-09).
// It starts a second Vitest run with `vitest.offline.config.ts`, which refuses any connection to a host other than
// this computer, and checks that the run passed and that the blocker really refuses an outside address.
import { spawnSync } from "node:child_process";
import { createServer } from "node:net";
import { describe, expect, it } from "vitest";
import { blockOutboundNetwork, isLoopbackHost } from "../support/block-outbound-network";

describe("T-OFF-01 the blocker", () => {
  it("knows which hosts are this computer", () => {
    for (const host of ["127.0.0.1", "localhost", "::1", "127.9.9.9"]) expect(isLoopbackHost(host)).toBe(true);
    for (const host of ["93.184.216.34", "example.test", "10.0.0.5"]) expect(isLoopbackHost(host)).toBe(false);
  });

  it("refuses an outside address and still allows loopback", async () => {
    const { connect } = await import("node:net");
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

describe("T-OFF-01 the whole F-005 suite with outbound network blocked", () => {
  it("passes", () => {
    // Why 600 s: F-014 added the register and internal-people suites, and the measured
    // offline run now takes 334 s (observed). The old 240 s limit was too short.
    const run = spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run", "--config", "vitest.offline.config.ts", "--maxWorkers=2"], {
      // Why maxBuffer: the child prints one connector log line per call, so with the F-014 suites
      // its output passes spawnSync's 1 MiB default and the child is killed (ENOBUFS, status 1).
      encoding: "utf8", timeout: 600_000, maxBuffer: 256 * 1024 * 1024, env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0" },
    });
    // A failure shows the child's failing lines and its summary. The tail of its output is
    // mostly connector log lines, so it does not name the failing test.
    const output = `${run.stdout}\n${run.stderr}`;
    const failureLines = output.split("\n").filter((line) => /FAIL|Error|Test Files|Tests\s/.test(line));
    const detail = `status=${run.status} signal=${run.signal} error=${run.error}\n${failureLines.join("\n")}`.slice(0, 4000);
    expect(run.status, detail).toBe(0);
    expect(run.stdout + run.stderr).toMatch(/Test Files\s+\d+ passed/);
  }, 620_000);
});
