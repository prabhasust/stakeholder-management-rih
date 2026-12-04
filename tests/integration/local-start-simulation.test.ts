// Integration test: one command starts the engine, the proxy, the probe and every mock offline.
// FR-030, NFR-002, NFR-INT-09, SIM-MCK-14, SIM-TEN-08, SIM-PRN-12, SC-006, T-INT-START, NV-02.
import { mkdtempSync } from "node:fs";
import { mockSeedFileNames } from "../../data/synthetic/seed-files";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { startLocalSimulation, type LocalSimulation } from "../../scripts/start-local";

let running: LocalSimulation | undefined;
afterEach(async () => { vi.restoreAllMocks(); await running?.close(); running = undefined; });

// Mock seeds only: F-009's sys-001-changes.json is the identity mock's input, not a mock of its own.
const seedNames = mockSeedFileNames("data/synthetic/seeds").map((name) => name.replace(".json", ""));

describe("F-043 local start", () => {
  it("FR-030 prints a ready line for each part with every non-loopback connection refused, then the elapsed seconds, and succeeds", async () => {
    const attempted: string[] = [];
    const connect = net.Socket.prototype.connect;
    vi.spyOn(net.Socket.prototype, "connect").mockImplementation(function (this: net.Socket, ...args: unknown[]) {
      const first = args[0] as { host?: string } | number | string;
      const host = typeof first === "object" ? first.host ?? "localhost" : "localhost";
      attempted.push(host);
      if (!["127.0.0.1", "::1", "localhost"].includes(host)) throw new Error("non-loopback connection refused");
      return (connect as (...inner: unknown[]) => net.Socket).apply(this, args);
    } as never);
    const lines: string[] = [];
    running = await startLocalSimulation({ write: (line) => lines.push(line), outputFolder: mkdtempSync(join(tmpdir(), "f043-start-")), ports: { mockControl: 0, engine: 0, proxy: 0 } });

    expect(running.ok).toBe(true);
    for (const part of ["scenario-engine", "ring-fence-probe", "direct-call-proxy", "mock-control"]) {
      expect(lines, part).toContain(`local-start: part=${part} result=ready`);
    }
    for (const seed of seedNames) expect(lines, seed).toContain(`local-start: part=mock-${seed.toUpperCase()} result=ready`);
    const elapsed = lines.find((line) => line.startsWith("local-start: elapsed-seconds="));
    expect(elapsed).toMatch(/^local-start: elapsed-seconds=\d+(\.\d+)?$/);
    expect(lines[lines.length - 1]).toBe(elapsed);
    expect(attempted.filter((host) => !["127.0.0.1", "::1", "localhost"].includes(host))).toEqual([]);
  });

  it("FR-030 the engine's ready line covers the government side, the invented officials and the test-only target", async () => {
    const lines: string[] = [];
    running = await startLocalSimulation({ write: (line) => lines.push(line), outputFolder: mkdtempSync(join(tmpdir(), "f043-start-")), ports: { mockControl: 0, engine: 0, proxy: 0 } });
    const health = await (await fetch(`${running.engineUrl}/v1/health`)).json();
    expect(health.ready).toBe(true);
    expect(health.components.filter((component: { ready: boolean }) => component.ready).map((component: { name: string }) => component.name).sort())
      .toEqual(["government-side", "ring-fence-probe", "scenario-engine", "test-only-target"]);
    expect(lines).toContain("local-start: part=scenario-engine result=ready");
  });

  it("NFR-002 the elapsed time is reported, never made a failure: the five minutes bind at F-048 (PD-01 option B)", async () => {
    const lines: string[] = [];
    running = await startLocalSimulation({ write: (line) => lines.push(line), outputFolder: mkdtempSync(join(tmpdir(), "f043-start-")), ports: { mockControl: 0, engine: 0, proxy: 0 } });
    expect(running.elapsedSeconds).toBeGreaterThanOrEqual(0);
    expect(running.ok).toBe(true);
  });

  it("FR-030 the started engine plays a sample through the started mocks", async () => {
    running = await startLocalSimulation({ write: () => undefined, outputFolder: mkdtempSync(join(tmpdir(), "f043-start-")), ports: { mockControl: 0, engine: 0, proxy: 0 } });
    const started = await fetch(`${running.engineUrl}/v1/scenario-runs`, {
      method: "POST", headers: { authorization: `Bearer ${running.environment!.controlCredential}`, "content-type": "application/json" },
      body: JSON.stringify({ scenarioId: "samples/tick", environmentMode: "simulated", timingMode: "fast", targetProfile: "test-only-target" }),
    });
    expect(started.status).toBe(201);
  });
});
