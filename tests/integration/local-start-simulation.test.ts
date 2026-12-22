// Integration test: one command starts the engine, the proxy, the probe and every mock offline.
// FR-030, NFR-002, NFR-INT-09, SIM-MCK-14, SIM-TEN-08, SIM-PRN-12, SC-006, T-INT-START, NV-02.
// F-013 T015: started through the shared helper. Its result lines carry the part's address (LS-03), so a ready line
// is matched by part name and `result=ready`.
import { mkdtempSync } from "node:fs";
import { mockSeedFileNames } from "../../data/synthetic/seed-files";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";

let running: StartedSystem | undefined;
afterEach(async () => { vi.restoreAllMocks(); await running?.stop(); running = undefined; });

// Mock seeds only: F-009's sys-001-changes.json is the identity mock's input, not a mock of its own.
const seedNames = mockSeedFileNames("data/synthetic/seeds").map((name) => name.replace(".json", ""));
const readyLine = (part: string) => new RegExp(`^local-start: part=${part}( url=\\S+)? result=ready$`);
// F-017 CR-F017-02 (ADR-F017-02): the mail and calendar seeds are served by their own mocks, not a generic part, so
// one seed still has exactly one ready part.
// F-019 (CR-F019-05 i4): the assistant seed sys-009 is served by its own part, `assistant-mock`, which replaced the
// readiness-only `mock-SYS-009`.
// F-041: the SaaS seed sys-017 likewise, by `saas-product-mock`.
// F-027 (CR-F027-06): the reports seed sys-008 likewise, by `reports-mock`.
const OUTLOOK_PART_FOR_SEED: Record<string, string> = {
  "sys-002": "outlook-mail", "sys-021": "outlook-calendar", "sys-008": "reports-mock", "sys-009": "assistant-mock",
  "sys-017": "saas-product-mock",
  // F-037 (CR-F037-04): the feeds and portal seeds are served by their own parts.
  "sys-013": "public-feeds-mock", "sys-023": "consultation-portal-mock",
  // F-040: the messaging seed is served by its own part.
  "sys-020": "messaging-mock",
  // F-033 (ADR-F033-07): the notes and workbooks seeds are served by their own parts.
  "sys-005": "onenote-notes", "sys-022": "excel-workbooks",
  // F-039 (CR-F039-05): the Dynamics 365, portal site and app client seeds are served by their own parts.
  "sys-015": "dynamics-365-mock", "sys-019": "portal-site-mock", "sys-024": "app-client-mock",
  // F-032 (ADR-F032-05): the Teams seed is served by its own part.
  "sys-003": "teams-mock",
};
const partForSeed = (seed: string) => OUTLOOK_PART_FOR_SEED[seed] ?? `mock-${seed.toUpperCase()}`;
const start = (lines: string[] = []) => startSystem({ write: (line) => lines.push(line), outputFolder: mkdtempSync(join(tmpdir(), "f043-start-")) });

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
    running = await start(lines);

    expect(lines.filter((line) => line.includes("result=failure"))).toEqual([]);
    for (const part of ["scenario-engine", "ring-fence-probe", "direct-call-proxy", "mock-control"]) {
      expect(lines.some((line) => readyLine(part).test(line)), part).toBe(true);
    }
    for (const seed of seedNames) expect(lines.some((line) => readyLine(partForSeed(seed)).test(line)), seed).toBe(true);
    const elapsed = lines.find((line) => line.startsWith("local-start: elapsed-seconds="));
    expect(elapsed).toMatch(/^local-start: elapsed-seconds=\d+(\.\d+)?$/);
    expect(lines[lines.length - 1]).toBe(elapsed);
    expect(attempted.filter((host) => !["127.0.0.1", "::1", "localhost"].includes(host))).toEqual([]);
  });

  it("FR-030 the engine's ready line covers the government side, the invented officials and the test-only target", async () => {
    const lines: string[] = [];
    running = await start(lines);
    const health = await (await fetch(`${running.simulation.engineUrl}/v1/health`)).json();
    expect(health.ready).toBe(true);
    expect(health.components.filter((component: { ready: boolean }) => component.ready).map((component: { name: string }) => component.name).sort())
      .toEqual(["government-side", "ring-fence-probe", "scenario-engine", "test-only-target"]);
    expect(lines.some((line) => readyLine("scenario-engine").test(line))).toBe(true);
  });

  it("NFR-002 the elapsed time is reported, never made a failure: the five minutes bind at F-048 (PD-01 option B)", async () => {
    const lines: string[] = [];
    running = await start(lines);
    expect(running.readySeconds).toBeGreaterThanOrEqual(0);
    expect(lines.filter((line) => line.includes("result=failure"))).toEqual([]);
  });

  it("FR-030 the started engine plays a sample through the started mocks", async () => {
    running = await start();
    const started = await fetch(`${running.simulation.engineUrl}/v1/scenario-runs`, {
      method: "POST", headers: { authorization: `Bearer ${running.simulation.environment.controlCredential}`, "content-type": "application/json" },
      body: JSON.stringify({ scenarioId: "samples/tick", environmentMode: "simulated", timingMode: "fast", targetProfile: "test-only-target" }),
    });
    expect(started.status).toBe(201);
  });
});
