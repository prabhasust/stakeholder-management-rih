// F-032 T033, start part (T-MCK-01; FR-032, SIM-MCK-13, SIM-MCK-14, SIM-MCK-18, Story 8 scenario 1): the Teams mock starts with
// every other part from the one start, offline and within five minutes, in place of the generic `mock-SYS-003` part, and
// holds the pack-derived seed.
import { mkdtempSync } from "node:fs";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { readTeamsSeed } from "../support/teams-seed-files";

const FIVE_MINUTES_SECONDS = 300;
const LOOPBACK = ["127.0.0.1", "::1", "localhost"];

let running: StartedSystem;
const refusedHosts: string[] = [];

beforeAll(async () => {
  // No tenant and no internet: every connection that is not to this computer is refused, and counted.
  const connect = net.Socket.prototype.connect;
  vi.spyOn(net.Socket.prototype, "connect").mockImplementation(function (this: net.Socket, ...args: unknown[]) {
    const first = args[0] as { host?: string } | number | string;
    const host = typeof first === "object" ? first.host ?? "localhost" : "localhost";
    if (!LOOPBACK.includes(host)) {
      refusedHosts.push(host);
      throw new Error("non-loopback connection refused");
    }
    return (connect as (...inner: unknown[]) => net.Socket).apply(this, args);
  } as never);
  running = await startSystem({ outputFolder: mkdtempSync(join(tmpdir(), "f032-start-")), write: () => undefined });
}, 320_000);
afterAll(async () => { vi.restoreAllMocks(); await running?.stop(); });

describe("T-MCK-01 the Teams mock starts with every other part", () => {
  it("starts as the `teams-mock` part on loopback, ready within five minutes, with no generic mock-SYS-003 part", () => {
    expect(running.partNames).toContain("teams-mock");
    expect(running.partNames).not.toContain("mock-SYS-003");
    expect(running.addresses["teams-mock"]).toMatch(/^https:\/\/127\.0\.0\.1:\d+$/);
    expect(running.readySeconds).toBeLessThanOrEqual(FIVE_MINUTES_SECONDS);
  });

  it("makes no connection to anything outside this computer", () => {
    expect(refusedHosts).toEqual([]);
  });

  it("holds the 2.32.0 seed: every item of sys-003 except the two fault fixtures", () => {
    const { mock, runId } = running.teamsMock;
    const seed = readTeamsSeed();
    expect(mock.seedSummary(runId)?.packVersion).toBe(seed.packVersion);
    const notifications = seed.records.filter((record) => record.mockSeedForm.itemKind === "activity-notification");
    expect(mock.seedSummary(runId)?.messageCount).toBeGreaterThanOrEqual(notifications.length);
  });

  it("listens on the address the started system reports, and the mock's own contract is the one the connector will read", () => {
    expect(running.teamsMock.baseUrl).toBe(`${running.addresses["teams-mock"]}/v1.0`);
    expect(running.teamsMock.mock.describe().contractVersion).toBe("1.0.0");
  });
});
