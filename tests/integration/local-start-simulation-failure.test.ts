// Integration test: a part that cannot start is reported, and the command fails. FR-030, T-INT-START-FAIL.
import { mkdtempSync } from "node:fs";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { startLocalSimulation, type LocalSimulation } from "../../scripts/start-local";

let running: LocalSimulation | undefined;
let blocker: net.Server | undefined;
afterEach(async () => {
  await running?.close(); running = undefined;
  await new Promise<void>((resolve) => { if (blocker) blocker.close(() => resolve()); else resolve(); });
  blocker = undefined;
});

async function occupyPort(): Promise<number> {
  blocker = net.createServer();
  await new Promise<void>((resolve) => blocker!.listen(0, "127.0.0.1", resolve));
  return (blocker.address() as net.AddressInfo).port;
}

describe("F-043 local start failure", () => {
  it("FR-030 a part whose port is in use prints failure, never ready, and the command reports failure", async () => {
    const taken = await occupyPort();
    const lines: string[] = [];
    running = await startLocalSimulation({
      write: (line) => lines.push(line), outputFolder: mkdtempSync(join(tmpdir(), "f043-start-")), ports: { mockControl: 0, engine: taken, proxy: 0 },
    });
    expect(running.ok).toBe(false);
    expect(lines).toContain("local-start: part=scenario-engine result=failure");
    expect(lines).not.toContain("local-start: part=scenario-engine result=ready");
    expect(lines).toContain("local-start: part=mock-control result=ready");
  });

  it("FR-030 a failure does not stop the other parts from being reported", async () => {
    const taken = await occupyPort();
    const lines: string[] = [];
    running = await startLocalSimulation({
      write: (line) => lines.push(line), outputFolder: mkdtempSync(join(tmpdir(), "f043-start-")), ports: { mockControl: 0, engine: 0, proxy: taken },
    });
    expect(running.ok).toBe(false);
    expect(lines).toContain("local-start: part=direct-call-proxy result=failure");
    expect(lines).toContain("local-start: part=ring-fence-probe result=ready");
    expect(lines.some((line) => line.startsWith("local-start: elapsed-seconds="))).toBe(true);
  });

  it("FR-030 the process exit code is 1 when any part failed", async () => {
    const taken = await occupyPort();
    running = await startLocalSimulation({
      write: () => undefined, outputFolder: mkdtempSync(join(tmpdir(), "f043-start-")), ports: { mockControl: 0, engine: taken, proxy: 0 },
    });
    expect(running.exitCode).toBe(1);
  });
});
