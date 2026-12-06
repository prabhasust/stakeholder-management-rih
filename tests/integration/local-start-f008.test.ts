// T098, T112 (TS-MOCK-06; FR-029, SIM-MCK-14, SIM-MCK-13, SIM-MCK-01, IT-101, SC-006, US4-1): with no network, the one
// start command prints a ready line for mock control and for the three F-008 mocks, `sys-010`, `sys-011` and `sys-012`,
// inside 300 seconds, and each of the three answers on the mock server the command started.
//
// The start as a whole succeeds only when every seed is loadable, and the identity seed (SYS-001) needs a person's review of
// its generation before it loads (FR-033). Until that review is recorded, the two tests that need the whole start to succeed
// fail for that reason alone; the ready-line and reachability tests below do not depend on it.
import { mkdtempSync } from "node:fs";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";

// F-013 T015: started through the shared helper. Its ready lines carry the part's address (LS-03).
const FIVE_MINUTES_SECONDS = 300;
const LOOPBACK = ["127.0.0.1", "::1", "localhost"];
const readyLine = (part: string) => new RegExp(`^local-start: part=${part}( url=\\S+)? result=ready$`);

let running: StartedSystem | undefined;
afterEach(async () => { vi.restoreAllMocks(); await running?.stop(); running = undefined; });

/** Starts the simulation with every connection that leaves this machine refused. Returns the lines and the hosts tried. */
async function startOffline(): Promise<{ lines: string[]; attempted: string[] }> {
  const attempted: string[] = [];
  const connect = net.Socket.prototype.connect;
  vi.spyOn(net.Socket.prototype, "connect").mockImplementation(function (this: net.Socket, ...args: unknown[]) {
    const first = args[0] as { host?: string } | number | string;
    const host = typeof first === "object" ? first.host ?? "localhost" : "localhost";
    attempted.push(host);
    if (!LOOPBACK.includes(host)) throw new Error("non-loopback connection refused");
    return (connect as (...inner: unknown[]) => net.Socket).apply(this, args);
  } as never);
  const lines: string[] = [];
  running = await startSystem({ write: (line) => lines.push(line), outputFolder: mkdtempSync(join(tmpdir(), "f008-start-")) });
  return { lines, attempted };
}

describe("TS-MOCK-06 FR-029 SIM-MCK-14: one start command brings up mock control and the three F-008 mocks offline", () => {
  it("prints a ready line for mock control and for sys-010, sys-011 and sys-012, and reaches nothing outside this machine", async () => {
    const { lines, attempted } = await startOffline();

    expect(lines.some((line) => readyLine("mock-control").test(line))).toBe(true);
    for (const mock of ["SYS-010", "SYS-011", "SYS-012"]) expect(lines.some((line) => readyLine(`mock-${mock}`).test(line)), mock).toBe(true);
    expect(attempted.filter((host) => !LOOPBACK.includes(host))).toEqual([]);
  });

  it("each of the three mocks answers on the server the command started (SIM-MCK-13)", async () => {
    await startOffline();
    const { environment } = running!.simulation;
    const credential = "MOCK-TOKEN-start-test";
    const start = async (path: string, body: unknown): Promise<{ runId: string; credential: string }> => {
      const reply = await fetch(`${environment.mockControlUrl}${path}`, {
        method: "POST", headers: { authorization: `Bearer ${credential}`, "content-type": "application/json" }, body: JSON.stringify(body),
      });
      expect(reply.status).toBe(201);
      return reply.json() as Promise<{ runId: string; credential: string }>;
    };
    const statusOf = async (run: { runId: string; credential: string }, path: string): Promise<{ mock: string }> => {
      const reply = await fetch(`${environment.mockControlUrl}/v1/mock-runs/${run.runId}${path}`, { headers: { authorization: `Bearer ${run.credential}` } });
      expect(reply.status, path).toBe(200);
      return reply.json() as Promise<{ mock: string }>;
    };

    const audit = await start("/v1/mock-runs", { personaId: "MOCK-TEST-PERSONA", seedName: "sys-010" });
    const monitoring = await start("/v1/seedless-mock-runs", { personaId: "MOCK-TEST-PERSONA", backend: "sys-011" });
    const privileged = await start("/v1/seedless-mock-runs", { personaId: "MOCK-TEST-PERSONA", backend: "sys-012" });

    expect((await statusOf(audit, "/m365/status")).mock).toBe("sys-010");
    expect((await statusOf(monitoring, "/siem/status")).mock).toBe("sys-011");
    expect((await statusOf(privileged, "/pam/status")).mock).toBe("sys-012");
  });

  it("SC-006 T112: the start is ready inside five minutes on this machine", async () => {
    const { lines } = await startOffline();

    expect(running!.readySeconds).toBeLessThan(FIVE_MINUTES_SECONDS);
    // Written next to the measurement, so the time can be read with the machine it was taken on (recorded in the build log).
    process.stderr.write(`f008 start measured: elapsed-seconds=${running!.readySeconds.toFixed(1)} lines=${lines.length}\n`);
  });

  // Needs the whole start to succeed, which needs the identity seed's review to be recorded by a person.
  it("the whole start succeeds with every part ready (passes once the identity seed has its review)", async () => {
    const { lines } = await startOffline();

    // The helper resolves only when every part is ready; a failure line would have made it reject.
    expect(lines.filter((line) => line.includes("result=failure"))).toEqual([]);
    expect(running).toBeDefined();
  });
});
